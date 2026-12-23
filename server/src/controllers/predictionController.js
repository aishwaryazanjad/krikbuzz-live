
import Prediction from "../models/Prediction.js";
import Match from "../models/Match.js";

// @desc    Submit a prediction for the next over
// @route   POST /api/matches/:id/predictions
// @access  Private
export const createPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;

    // Validate required fields
    if (
      innings === undefined ||
      over === undefined ||
      !bucket
    ) {
      return res.status(400).json({
        success: false,
        message: "Innings, over and bucket are required."
      });
    }

    // Validate innings and over
    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      ![1, 2].includes(innings) ||
      over < 0 ||
      over > 19
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid innings or over."
      });
    }

    // Validate prediction bucket
    const allowedBuckets = ["0-5", "6-10", "11+"];

    if (!allowedBuckets.includes(bucket)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prediction bucket."
      });
    }

    // Find match
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found."
      });
    }

    if (match.status !== "LIVE") {
      return res.status(400).json({
        success: false,
        message: "Predictions are closed for this match."
      });
    }

    // Only allow predictions for the next over
    const currentOver = Math.floor(match.legalBalls / 6);

    if (
      innings !== match.currentInnings ||
      over !== currentOver + 1
    ) {
      return res.status(400).json({
        success: false,
        message: `You can only predict the next over (${currentOver + 1}).`
      });
    }

    // Save prediction
    const prediction = await Prediction.create({
      matchId,
      userId: req.user._id,
      innings,
      over,
      bucket,
      points: 0,
      result: "PENDING"
    });

    return res.status(201).json({
      success: true,
      message: "Prediction submitted successfully!",
      prediction
    });

  } catch (error) {
    // Prevent duplicate predictions
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted for this over."
      });
    }

    console.error("Prediction error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit prediction."
    });
  }
};
