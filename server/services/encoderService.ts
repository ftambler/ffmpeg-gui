import { spawnSync } from "node:child_process";
import { BadRequestError } from "../controllers/errors.js";
import { getEncoders } from "../infrastructure/ffmpegInfra.js";
import { EncodingSpeed, encodingSpeeds } from "../types/RenderOptions.js";

let cachedBestEncoder: string | null = null;

const priority = [
  "h264_nvenc",
  "h264_qsv",
  "h264_videotoolbox",
  "h264_amf",
  "libx264",
];

function canUseEncoder(encoder: string): boolean {
  if (encoder === "libx264") {
    return true;
  }

  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=size=128x128:rate=1",
      "-frames:v",
      "1",
      "-c:v",
      encoder,
      "-f",
      "null",
      "-"
    ],
    { encoding: "utf8" }
  );

  return result.status === 0;
}

function detectBestEncoder(): string {
  const encoders = new Set(getEncoders());

  for (const encoder of priority) {
    if (!encoders.has(encoder)) {
      continue;
    }

    if (canUseEncoder(encoder)) {
      return encoder;
    }

    console.warn(`Encoder ${encoder} detected but unusable`);
  }

  return "libx264";
}

export function getBestEncoder(): string {
  if (!cachedBestEncoder) {
    cachedBestEncoder = detectBestEncoder();

    console.log(
      `Selected ${cachedBestEncoder === "libx264" ? "CPU" : "hardware"
      } encoder: ${cachedBestEncoder}`
    );
  }

  return cachedBestEncoder;
}

export function invalidateEncoder(): void {
  cachedBestEncoder = "libx264";
}

type EncoderConfig = {
  args: string[];
  // Left out when the encoder has no speed setting
  speedArgs?: Record<EncodingSpeed, string[]>;
};

const configs: Record<string, EncoderConfig> = {
  h264_nvenc: {
    args: [
      "-c:v", "h264_nvenc",
      "-rc", "vbr",
      "-cq", "18",
      "-b:v", "0"
    ],
    speedArgs: {
      "very-fast": ["-preset", "p1"],
      fast: ["-preset", "p3"],
      balanced: ["-preset", "p4"],
      slow: ["-preset", "p6"],
      "very-slow": ["-preset", "p7"]
    }
  },

  h264_qsv: {
    args: [
      "-c:v", "h264_qsv",
      "-global_quality", "18"
    ],
    speedArgs: {
      "very-fast": ["-preset", "veryfast"],
      fast: ["-preset", "fast"],
      balanced: ["-preset", "medium"],
      slow: ["-preset", "slow"],
      "very-slow": ["-preset", "veryslow"]
    }
  },

  h264_videotoolbox: {
    args: [
      "-c:v", "h264_videotoolbox",
      "-q:v", "85"
    ]
  },

  h264_amf: {
    args: [
      "-c:v", "h264_amf",
      "-rc", "vbr_peak",
      "-cq", "18"
    ],
    speedArgs: {
      "very-fast": ["-quality", "speed"],
      fast: ["-quality", "speed"],
      balanced: ["-quality", "balanced"],
      slow: ["-quality", "quality"],
      "very-slow": ["-quality", "quality"]
    }
  },

  libx264: {
    args: [
      "-c:v", "libx264",
      "-crf", "18"
    ],
    speedArgs: {
      "very-fast": ["-preset", "veryfast"],
      fast: ["-preset", "fast"],
      balanced: ["-preset", "medium"],
      slow: ["-preset", "slow"],
      "very-slow": ["-preset", "veryslow"]
    }
  }
};

export function parseEncodingSpeed(value: unknown): EncodingSpeed {
  if (value === undefined) return "very-fast";

  const speed = encodingSpeeds.find(s => s === value);
  if (!speed) {
    throw new BadRequestError(`Encoding speed must be one of: ${encodingSpeeds.join(", ")}`);
  }

  return speed;
}

export function buildVideoEncoderArgs(speed: EncodingSpeed, encoder = getBestEncoder()): string[] {
  const { args, speedArgs } = configs[encoder] ?? configs.libx264;
  return [...args, ...(speedArgs?.[speed] ?? [])];
}
