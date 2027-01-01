import { RenderOptions } from "../types/RenderOptions.js";

const PROGRESS_STEP = 25;

export type ClipDetails = {
  number: number;
  clipCount: number;
  inputFile: string;
  startTime: number;
  endTime: number;
  usedTracks: number[]; // positions in the input file, starting at 0
  trackCount: number;
};

function formatTime(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  const rest = (tenths % 600) / 10;
  return `${minutes}:${rest < 10 ? "0" : ""}${rest}`;
}

function describeTracks(usedTracks: number[], trackCount: number): string {
  if (!trackCount) return "no audio";
  if (!usedTracks.length) return `audio off (0 of ${trackCount} tracks)`;

  const numbers = usedTracks.map(t => t + 1).join(", ");
  return `audio ${usedTracks.length === 1 ? "track" : "tracks"} ${numbers} of ${trackCount}`;
}

/** Logs a render in a few short lines instead of every progress update. */
export function createRenderLog(outputFile: string) {
  const startedAt = Date.now();
  const log = (text: string) => console.log(`[${outputFile}] ${text}`);
  let lastStep = 0;

  return {
    started(clipCount: number, { encodingSpeed, audioMode }: RenderOptions) {
      const clips = `${clipCount} ${clipCount === 1 ? "clip" : "clips"}`;
      const audio = audioMode === "merge" ? "merged" : "separate";
      log(`Started: ${clips}, speed ${encodingSpeed.replace("-", " ")}, audio tracks ${audio}`);
    },
    clip({ number, clipCount, inputFile, startTime, endTime, usedTracks, trackCount }: ClipDetails) {
      const times = `${formatTime(startTime)} to ${formatTime(endTime)}`;
      log(`Clip ${number}/${clipCount}: ${inputFile}, ${times}, ${describeTracks(usedTracks, trackCount)}`);
    },
    progress(percent: number, message = "") {
      const step = Math.floor(percent / PROGRESS_STEP) * PROGRESS_STEP;
      if (step <= lastStep || step >= 100) return;

      lastStep = step;
      log(`${step}% ${message}`);
    },
    finished() {
      log(`Finished in ${Math.round((Date.now() - startedAt) / 1000)}s`);
    },
    failed(reason: string) {
      log(`Failed: ${reason}`);
    }
  };
}
