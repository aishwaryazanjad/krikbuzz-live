
import Match from "../models/Match.js";

// Create the demo match if it does not already exist
export const ensureDemoMatch = async () => {
  try {
    let match = await Match.findOne({ matchId: "demo" });

    if (match) {
      console.log("Demo match already exists!");
      return match;
    }

    match = await Match.create({
      matchId: "demo",
      teamA: "India",
      teamB: "Australia",
      status: "LIVE",
      currentInnings: 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0
    });

    console.log("Demo match created successfully!");

    return match;

  } catch (error) {
    console.error("Demo match creation failed:", error.message);
    throw error;
  }
};
