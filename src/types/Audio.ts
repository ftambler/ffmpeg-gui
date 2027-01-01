export type AudioTrack = {
  channels: number
  sampleRate: number
  title?: string
  language?: string
}

export type AudioMode = "separate" | "merge"
