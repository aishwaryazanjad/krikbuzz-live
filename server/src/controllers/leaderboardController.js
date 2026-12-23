
import User from "../models/User.js";
import Prediction from "../models/Prediction.js";

// Get leaderboard rankings
export const getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({
      role: "fan"
    })
      .select("username avatar totalPoints")
      .sort({
        totalPoints: -1,
        createdAt: 1
      })
      .limit(100)
      .lean();

    const leaderboard = await Promise.all(
      users.map(async (user, index) => {
        const correctPredictions = await Prediction.countDocuments({
          userId: user._id,
          result: "CORRECT"
        });

        return {
          rank: index + 1,
          userId: user._id,
          username: user.username,
          avatar: user.avatar || "",
          totalPoints: user.totalPoints || 0,
          correctPredictions
        };
      })
    );

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      leaderboard
    });
  } catch (error) {
    console.error("Leaderboard error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch leaderboard."
    });
  }
};

// Get the logged-in user's leaderboard position
export const getMyRank = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("username avatar totalPoints")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    const rank = await User.countDocuments({
      role: "fan",
      totalPoints: { $gt: user.totalPoints || 0 }
    }) + 1;

    const correctPredictions = await Prediction.countDocuments({
      userId: user._id,
      result: "CORRECT"
    });

    res.status(200).json({
      success: true,
      rank,
      username: user.username,
      totalPoints: user.totalPoints || 0,
      correctPredictions
    });
  } catch (error) {
    console.error("My rank error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch your rank."
    });
  }
};
