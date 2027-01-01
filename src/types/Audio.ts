export type AudioTrack = {
  channels: number
  sampleRate: number
  canDecode: boolean // false when the server has no decoder for it
  title?: string
  language?: string
}

export type AudioMode = "separate" | "merge"
