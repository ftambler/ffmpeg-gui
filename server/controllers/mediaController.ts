import { Request, Response } from "express";
import { config } from "../config.js";
import { getAudioTracks } from "../services/audioService.js";
import { safeJoin } from "../utils/PathUtils.js";

export async function handleAudioTracks(req: Request, res: Response) {
  const file = req.query.file;

  if (typeof file !== "string" || !file) {
    res.status(400).json({ message: "Missing file name" });
    return;
  }

  try {
    res.json({ tracks: await getAudioTracks(safeJoin(config.inputFolder, file)) });
  } catch (err) {
    console.warn("Could not read audio tracks.", err);
    res.status(404).json({ message: `Could not read ${file} in the input folder` });
  }
}
