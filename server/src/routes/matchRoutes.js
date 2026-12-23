
import express from "express";

import {
  getMatches,
  getMatchById,
} from "../controllers/matchController.js";

import { getBalls } from "../controllers/ballController.js";
import { createPrediction } from "../controllers/predictionController.js";
import { askMatch } from "../controllers/askController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all matches
router.get("/", getMatches);

// Create a prediction (logged-in users only)
router.post("/:id/predictions", protect, createPrediction);

// Get ball-by-ball commentary
router.get("/:id/balls", getBalls);

// Ask the Match AI
router.post("/:id/ask", askMatch);

// Get match details
router.get("/:id", getMatchById);

export default router;
