export type AudioMode = "separate" | "merge";

export type AudioTrack = {
  channels: number;
  sampleRate: number;
  title?: string;
  language?: string;
};
