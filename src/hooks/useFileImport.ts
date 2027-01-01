import { RenderService } from "../services/renderService";
import type { MediaDraft } from "../types/MediaDraft";

export function useFileImport() {
  async function getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");

      video.preload = "metadata";

      const cleanup = () => {
        URL.revokeObjectURL(url);
        video.removeAttribute("src");
        video.load();
      };

      video.onloadedmetadata = () => {
        const duration = Number.isFinite(video.duration)
          ? Math.max(0, video.duration)
          : 0;

        cleanup();
        resolve(duration);
      };

      video.onerror = () => {
        cleanup();
        resolve(0);
      };

      video.src = url;
    });
  }

  async function createClips(files: File[]): Promise<MediaDraft[]> {
    return Promise.all(
      files.map(async (file) => {
        const [duration, audioTracks] = await Promise.all([
          getVideoDuration(file),
          RenderService.getAudioTracks(file.name).catch(() => null),
        ]);

        return {
          id: crypto.randomUUID(),
          file,
          audioTracks,
          selectedTracks: audioTracks?.map((_, i) => i).filter((i) => audioTracks[i].canDecode) ?? [],
          startTime: 0,
          endTime: duration,
          timelineStartTime: 0,
        };
      })
    );
  }

  return { createClips };
}