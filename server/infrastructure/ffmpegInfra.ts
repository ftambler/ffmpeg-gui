import { execFile, spawn, spawnSync } from "child_process";
import path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

type RunOptions = {
  onProgress?: (data: Record<string, string>) => void;
};

export function getEncoders(): string[] {
  const result = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], {
    encoding: "utf8"
  });

  const output = result.stdout ?? "";

  return output
    .split("\n")
    .filter((line: string) => line.startsWith(" V"))
    .map((line: string) => line.trim().split(/\s+/)[1]);
}

let cachedDecodableCodecs: Set<string> | null = null;

/** Names of the codecs this ffmpeg can read. */
export function getDecodableCodecs(): Set<string> {
  if (!cachedDecodableCodecs) {
    const { stdout } = spawnSync("ffmpeg", ["-hide_banner", "-codecs"], { encoding: "utf8" });

    // Lines look like " DEAIL. aac   AAC (Advanced Audio Coding)", D means it can decode
    cachedDecodableCodecs = new Set(
      (stdout ?? "")
        .split("\n")
        .filter(line => line.startsWith(" D"))
        .map(line => line.trim().split(/\s+/)[1])
    );
  }

  return cachedDecodableCodecs;
}

type ProbedStream = {
  codec_type?: string;
  codec_name?: string; // missing when ffmpeg does not know the codec
  sample_rate?: string;
  channels?: number;
  tags?: { title?: string; name?: string; language?: string };
};

export async function probeStreams(inputPath: string): Promise<ProbedStream[]> {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v", "error",
    "-show_streams",
    "-of", "json",
    inputPath
  ]).catch(() => {
    throw new Error(`Could not read ${path.basename(inputPath)}`);
  });

  return JSON.parse(stdout).streams ?? [];
}

export function runFFmpeg(
  args: string[],
  options?: RunOptions
): Promise<void> {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-hide_banner",
      "-loglevel", "error",
      ...args,
      "-progress", "pipe:1",
      "-nostats"
    ]);

    let buffer = "";

    let currentBlock: Record<string, string> = {};

    ffmpeg.stdout.on("data", (chunk: { toString: () => string; }) => {
      buffer += chunk.toString();
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const [key, value] = line.split("=");
        if (!key || !value) continue;

        const k = key.trim();
        const v = value.trim();

        currentBlock[k] = v;

        if (k === "progress") {
          options?.onProgress?.(currentBlock);
          currentBlock = {};
        }
      }
    });

    // Only kept to explain a failure, the first line usually has the cause
    let errors = "";

    ffmpeg.stderr.on("data", (chunk) => {
      if (errors.length < 2000) errors += chunk.toString();
    });

    ffmpeg.on("close", (code: number) => {
      if (code === 0) resolve();
      else {
        // Without the "[out#0/mp4 @ 0x56...]" prefix
        const reason = errors.trim().split("\n")[0].replace(/^(\[[^\]]*\] )+/, "");
        reject(new Error(`FFmpeg exited with code ${code}${reason && `: ${reason}`}`));
      }
    });

    ffmpeg.on("error", reject);
  });
}