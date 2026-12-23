
import dotenv from "dotenv";
import mongoose from "mongoose";

import Match from "./src/models/Match.js";
import Ball from "./src/models/Ball.js";
import Prediction from "./src/models/Prediction.js";

dotenv.config();

async function resetDemo() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected.");

    await Ball.deleteMany({ matchId: "demo" });
    await Prediction.deleteMany({ matchId: "demo" });

    const result = await Match.updateOne(
      { matchId: "demo" },
      {
        $set: {
          status: "LIVE",
          currentInnings: 1,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
        },
      }
    );

    if (result.matchedCount === 0) {
      console.log("Demo match not found.");
    } else {
      console.log("Demo match reset successfully!");
      console.log("Score: 0/0 | Innings: 1 | Status: LIVE");
    }
  } catch (error) {
    console.error("Reset failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetDemo();
