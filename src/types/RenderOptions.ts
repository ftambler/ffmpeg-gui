import type { AudioMode } from "./Audio";

export type EncodingSpeed = "very-fast" | "fast" | "balanced" | "slow" | "very-slow";

export const encodingSpeeds: { value: EncodingSpeed; label: string }[] = [
  { value: "very-fast", label: "Very fast" },
  { value: "fast", label: "Fast" },
  { value: "balanced", label: "Balanced" },
  { value: "slow", label: "Slow" },
  { value: "very-slow", label: "Very slow" },
];

export type RenderOptions = {
  audioMode: AudioMode;
  encodingSpeed: EncodingSpeed;
};
