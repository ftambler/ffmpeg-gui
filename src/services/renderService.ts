import { api } from "../api/axios";
import type { AudioMode, AudioTrack } from "../types/Audio";
import type { MediaPayload } from "../types/MediaDraft";

export class RenderService {
  static async requestTimelineRender( media: MediaPayload[], outputFile: string, audioMode: AudioMode): Promise<{ jobId: string }> {
    const response = await api.post("/video/render", { media, outputFile, audioMode });

    return response.data;
  }

  static async getAudioTracks(file: string): Promise<AudioTrack[]> {
    const response = await api.get("/video/audio-tracks", { params: { file } });

    return response.data.tracks;
  }
}