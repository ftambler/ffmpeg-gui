import { runFFmpeg } from "../infrastructure/ffmpegInfra.js";
import { buildVideoEncoderArgs, getBestEncoder, recheckEncoder } from "./encoderService.js";
import { EncodingSpeed } from "../types/RenderOptions.js";

type TrimOptions = {
  inputPath: string;
  outputPath: string;
  start: number;
  end: number;
  reencode?: boolean;
  audioArgs?: string[];
  encodingSpeed?: EncodingSpeed;
  onProgress?: (data: Record<string, string>) => void;
};

async function executeTrim(options: TrimOptions, encoderArgs: string[]): Promise<void> {
  const { inputPath, outputPath, start, end, reencode = true, audioArgs = [], onProgress } = options;

  const args = reencode
    ? [
      "-ss", start.toString(),
      "-i", inputPath,
      "-t", (end - start).toString(),
      ...audioArgs,
      ...encoderArgs,
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      "-y",
      outputPath
    ]
    : [
      "-ss", start.toString(),
      "-t", (end - start).toString(),
      "-i", inputPath,
      "-c", "copy",
      "-y",
      outputPath
    ];

  return runFFmpeg(args, { onProgress });
}

export async function trimVideo(options: TrimOptions): Promise<void> {
  const { encodingSpeed = "very-fast" } = options;

  if (!options.reencode) {
    return executeTrim(options, []);
  }

  const encoder = getBestEncoder();

  try {
    await executeTrim(
      options,
      buildVideoEncoderArgs(encodingSpeed, encoder)
    );
  } catch (error) {
    if (encoder === "libx264") throw error;

    const reason = error instanceof Error ? error.message : error;
    console.warn(`GPU failed on this clip, using the CPU instead. ${reason}`);
    recheckEncoder(encoder);

    await executeTrim(
      options,
      buildVideoEncoderArgs(encodingSpeed, "libx264")
    );
  }
}

export async function concatVideos(concatFilePath: string, outputPath: string, metadataArgs: string[] = []) {
  return runFFmpeg([
    "-f", "concat",
    "-safe", "0",
    "-i", concatFilePath,
    "-map", "0:v?",
    "-map", "0:a?",
    "-c", "copy",
    ...metadataArgs,
    "-y",
    outputPath
  ]);
}