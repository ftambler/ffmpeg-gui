import { Router } from "express";
import { handleVideoEdit } from "../controllers/renderController.js";
import { handleProgressStream } from "../controllers/jobsController.js";
import { handleAudioTracks } from "../controllers/mediaController.js";

const router = Router();

router.get("/video/audio-tracks", handleAudioTracks);

router.get("/video/progress/:jobId", handleProgressStream);

router.post("/video/render", handleVideoEdit);

export default router;
