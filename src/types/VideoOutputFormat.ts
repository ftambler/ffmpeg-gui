export type VideoOutputFormat = "mp4" | "mkv" | "mov";
export const videoOutputFormats: VideoOutputFormat[] = ["mp4", "mkv", "mov"];

// Formats that can hold more than one audio track
export const multiTrackFormats: VideoOutputFormat[] = ["mp4", "mkv", "mov"];