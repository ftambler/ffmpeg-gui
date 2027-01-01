import { api } from "../api/axios";
import type { AudioTrack } from "../types/Audio";
import type { MediaPayload } from "../types/MediaDraft";
import type { RenderOptions } from "../types/RenderOptions";

export class RenderService {
  static async requestTimelineRender( media: MediaPayload[], outputFile: string, options: RenderOptions): Promise<{ jobId: string }> {
    const response = await api.post("/video/render", { media, outputFile, ...options });

    return response.data;
  }

  static async getAudioTracks(file: string): Promise<AudioTrack[]> {
    const response = await api.get("/video/audio-tracks", { params: { file } });

    return response.data.tracks;
  }
}