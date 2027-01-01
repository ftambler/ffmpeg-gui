import type { AudioTrack } from "./Audio";

export type MediaDraft = {
  id: string
  file: File
  audioTracks: AudioTrack[] | null // null when the server could not read the file
  selectedTracks: number[] // positions in audioTracks
  startTime: number
  endTime: number
  timelineStartTime: number
}

export type MediaPayload = {
  inputFile: string
  startTime: number
  endTime: number
  timelineStartTime: number
  audioTracks?: number[]
}