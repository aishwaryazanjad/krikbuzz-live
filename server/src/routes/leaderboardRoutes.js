
import express from "express";
import {
  getLeaderboard,
  getMyRank
} from "../controllers/leaderboardController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getLeaderboard);
router.get("/my-rank", protect, getMyRank);

export default router;
