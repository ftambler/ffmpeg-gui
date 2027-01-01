import { getDecodableCodecs, probeStreams } from "../infrastructure/ffmpegInfra.js";
import { BadRequestError } from "../controllers/errors.js";
import { AudioMode, AudioTrack } from "../types/Audio.js";

export type OutputTrack = {
  layout: string;
  sampleRate: number;
  title?: string;
  language?: string;
};

export type AudioPlan = {
  outputTracks: OutputTrack[];
  // clipSources[clip][outputTrack] = input tracks to use, empty for silence
  clipSources: number[][][];
};

const DEFAULT_SAMPLE_RATE = 48000;
const DEFAULT_LAYOUT = "stereo";
const LAYOUTS: Record<number, string> = { 1: "mono", 2: "stereo", 6: "5.1", 8: "7.1" };

export async function getAudioTracks(inputPath: string): Promise<AudioTrack[]> {
  const streams = await probeStreams(inputPath);

  return streams
    .filter(s => s.codec_type === "audio")
    .map(s => ({
      channels: s.channels || 2,
      sampleRate: Number(s.sample_rate) || DEFAULT_SAMPLE_RATE,
      canDecode: getDecodableCodecs().has(s.codec_name ?? ""),
      // mp4 and mov store the track title as "name"
      title: s.tags?.title ?? s.tags?.name,
      language: s.tags?.language === "und" ? undefined : s.tags?.language
    }));
}

export function parseAudioMode(value: unknown): AudioMode {
  if (value === undefined) return "separate";

  if (value !== "separate" && value !== "merge") {
    throw new BadRequestError("Audio mode must be 'separate' or 'merge'");
  }

  return value;
}

function sharedValueOr<T>(values: T[], fallback: T): T {
  return values.every(v => v === values[0]) ? values[0] : fallback;
}

// The value all inputs agree on, ignoring those that do not have one
function commonName(values: (string | undefined)[]): string | undefined {
  const names = new Set(values.filter(Boolean));
  return names.size === 1 ? [...names][0] : undefined;
}

/**
 * Decides which audio tracks the output has and where each clip takes them from.
 * Clips are joined with "-c copy", so all of them must end up with the same tracks.
 */
export function planAudio(
  clips: { tracks: AudioTrack[]; selected?: number[] }[],
  mode: AudioMode
): AudioPlan {
  const picks = clips.map(({ tracks, selected }) =>
    // One unreadable track would make the whole render fail
    tracks.map((_, i) => i).filter(i => tracks[i].canDecode && (selected?.includes(i) ?? true))
  );
  const usedTracks = [...new Set(picks.flat())].sort((a, b) => a - b);

  // In separate mode tracks are matched by position across clips
  const clipSources = picks.map(pick => {
    if (!usedTracks.length) return [];
    return mode === "merge" ? [pick] : usedTracks.map(t => pick.filter(p => p === t));
  });

  const outputCount = clipSources[0]?.length ?? 0;

  const outputTracks = Array.from({ length: outputCount }, (_, out): OutputTrack => {
    const inputs = clips.flatMap(({ tracks }, c) => clipSources[c][out].map(t => tracks[t]));
    const isMixed = clipSources.some(sources => sources[out].length > 1);

    return {
      layout: sharedValueOr(inputs.map(i => LAYOUTS[i.channels] ?? DEFAULT_LAYOUT), DEFAULT_LAYOUT),
      sampleRate: sharedValueOr(inputs.map(i => i.sampleRate), DEFAULT_SAMPLE_RATE),
      title: isMixed ? undefined : commonName(inputs.map(i => i.title)),
      language: isMixed ? undefined : commonName(inputs.map(i => i.language))
    };
  });

  return { outputTracks, clipSources };
}

/** Arguments that produce the planned audio tracks for one clip, plus its video. */
export function buildAudioArgs(outputTracks: OutputTrack[], sources: number[][]): string[] {
  const videoMap = ["-map", "0:V:0?"];
  if (!outputTracks.length) return [...videoMap, "-an"];

  const filters = outputTracks.flatMap(({ layout, sampleRate }, out) => {
    const inputs = sources[out];

    if (!inputs.length) {
      return [`anullsrc=r=${sampleRate}:cl=${layout}[out${out}]`];
    }

    // first_pts=0 keeps tracks in sync when one starts later than the video
    const prepared = inputs.map(track =>
      `[0:a:${track}]aresample=${sampleRate}:async=1:first_pts=0,aformat=channel_layouts=${layout}[t${out}_${track}]`
    );
    const labels = inputs.map(track => `[t${out}_${track}]`).join("");

    // Mixing at full volume can clip, so the limiter catches the peaks
    const mix = inputs.length > 1
      ? `amix=inputs=${inputs.length}:normalize=0,alimiter=limit=0.95:level=false,`
      : "";

    // apad fills with silence up to the clip length (cut by -t) when audio ends early
    return [...prepared, `${labels}${mix}apad[out${out}]`];
  });

  return [
    "-filter_complex", filters.join(";"),
    ...videoMap,
    ...outputTracks.flatMap((_, out) => ["-map", `[out${out}]`])
  ];
}

/** Arguments that name the tracks of the final file. */
export function buildTrackMetadataArgs(outputTracks: OutputTrack[]): string[] {
  return outputTracks.flatMap(({ title, language }, i) => [
    ...(title ? [`-metadata:s:a:${i}`, `title=${title}`] : []),
    ...(language ? [`-metadata:s:a:${i}`, `language=${language}`] : [])
  ]);
}
