export type AudioMode = "separate" | "merge";

export type AudioTrack = {
  channels: number;
  sampleRate: number;
  canDecode: boolean;
  title?: string;
  language?: string;
};
