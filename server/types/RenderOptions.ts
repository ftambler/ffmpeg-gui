import { AudioMode } from "./Audio.js";

export const encodingSpeeds = ["very-fast", "fast", "balanced", "slow", "very-slow"] as const;
export type EncodingSpeed = typeof encodingSpeeds[number];

export type RenderOptions = {
  audioMode: AudioMode;
  encodingSpeed: EncodingSpeed;
};
