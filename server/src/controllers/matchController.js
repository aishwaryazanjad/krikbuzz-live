
import Match from "../models/Match.js";

// @desc    Get all cricket matches
// @route   GET /api/matches
// @access  Public

export const getMatches = async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: matches.length,
      matches
    });

  } catch (error) {
    console.error("Get matches error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch matches."
    });
  }
};

// @desc    Get a single match by matchId
// @route   GET /api/matches/:id
// @access  Public

export const getMatchById = async (req, res) => {
  try {
    const match = await Match.findOne({
      matchId: req.params.id
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found."
      });
    }

    res.status(200).json({
      success: true,
      match
    });

  } catch (error) {
    console.error("Get match error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch match."
    });
  }
};
