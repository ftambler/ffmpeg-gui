import { useEffect, useState, type RefObject } from "react";
import type { TrackPlayer } from "../utils/trackPlayer";

type TrackPreviewOptions = {
  videoRef: RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  file: File;
  trackCount: number;
  selectedTracks: number[];
};

/** Makes the video play the selected audio tracks, or its first one when the browser can't. */
export function useTrackPreview({ videoRef, videoUrl, file, trackCount, selectedTracks }: TrackPreviewOptions) {
  const [player, setPlayer] = useState<TrackPlayer | null>(null);
  const [isUnavailable, setIsUnavailable] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl || trackCount < 2) return;

    let isActive = true;
    let created: TrackPlayer | undefined;
    const handleFailure = () => {
      if (isActive) setIsUnavailable(true);
    };

    // Loaded on demand to keep the main page small
    import("../utils/trackPlayer")
      .then(({ createTrackPlayer }) => createTrackPlayer(video, file, handleFailure))
      .then((newPlayer) => {
        if (!isActive) return newPlayer.dispose();
        created = newPlayer;
        setPlayer(newPlayer);
      })
      .catch(handleFailure);

    return () => {
      isActive = false;
      created?.dispose();
    };
  }, [videoRef, videoUrl, file, trackCount]);

  useEffect(() => {
    player?.setSelected(selectedTracks);
  }, [player, selectedTracks]);

  // A single track is already what the video plays, so it only needs muting
  const isSilenced = trackCount === 1 && selectedTracks.length === 0;

  useEffect(() => {
    if (trackCount === 1 && videoRef.current) videoRef.current.muted = isSilenced;
  }, [videoRef, videoUrl, trackCount, isSilenced]);

  return { isUnavailable };
}
