export type Media = {
  inputFile: string;
  startTime: number;
  endTime: number;
  timelineStartTime: number;
  audioTracks?: number[]; // positions among the audio tracks, starting at 0; all when missing
};