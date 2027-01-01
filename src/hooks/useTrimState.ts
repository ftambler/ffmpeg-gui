import { useState } from "react";
import type { MediaDraft } from "../types/MediaDraft";

export type TrimDraft = { start: number; end: number; selectedTracks: number[] };

export function useTrimState() {
  const [target, setTarget] = useState<MediaDraft | null>(null);
  const [draft, setDraft] = useState<TrimDraft | null>(null);

  function open(clip: MediaDraft) {
    setTarget(clip);
    setDraft({
      start: clip.startTime,
      end: clip.endTime,
      selectedTracks: clip.selectedTracks,
    });
  }

  function close() {
    setTarget(null);
    setDraft(null);
  }

  function setRange(start: number, end: number) {
    setDraft((prev) => prev && { ...prev, start, end });
  }

  function toggleTrack(track: number) {
    setDraft((prev) => prev && {
      ...prev,
      selectedTracks: prev.selectedTracks.includes(track)
        ? prev.selectedTracks.filter((t) => t !== track)
        : [...prev.selectedTracks, track].sort((a, b) => a - b),
    });
  }

  return { target, draft, setRange, toggleTrack, open, close };
}