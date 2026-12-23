
import Ball from "../models/Ball.js";
import Match from "../models/Match.js";

// @desc Get ball-by-ball commentary
// @route GET /api/matches/:id/balls?since=0
// @access Public

export const getBalls = async (req, res) => {
  try {
    const { id } = req.params;

    const since = Number(req.query.since || 0);

    if (!Number.isInteger(since) || since < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid sequence number."
      });
    }

    const match = await Match.findOne({ matchId: id });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found."
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since }
    }).sort({ seq: 1 });

    res.status(200).json({
      success: true,
      count: balls.length,
      balls
    });

  } catch (error) {
    console.error("Get balls error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch ball-by-ball updates."
    });
  }
};
