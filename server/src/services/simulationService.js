
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";
import User from "../models/User.js";
import { broadcastBall } from "../websocket/wsServer.js";

let simulationInterval = null;
let simulationRunning = false;

const MATCH_ID = "demo";
const BALL_INTERVAL = 10000;
const MAX_LEGAL_BALLS = 120;
const MAX_WICKETS = 10;

// Generate a delivery
const generateDelivery = () => {
  const random = Math.random();

  let runs = 0;
  let extras = 0;
  let extraType = "none";
  let wicket = false;
  let wicketType = "";

  if (random < 0.05) {
    extras = 1;
    extraType = "wide";
  } else if (random < 0.08) {
    extras = 1;
    extraType = "no-ball";
    runs = Math.random() < 0.5 ? 0 : 1;
  } else if (random < 0.15) {
    wicket = true;
    wicketType = "bowled";
  } else if (random < 0.35) {
    runs = 0;
  } else if (random < 0.65) {
    runs = 1;
  } else if (random < 0.80) {
    runs = 2;
  } else if (random < 0.90) {
    runs = 4;
  } else {
    runs = 6;
  }

  return {
    runs,
    extras,
    extraType,
    wicket,
    wicketType
  };
};

// Convert total runs into a prediction bucket
const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

// Calculate prediction points
const calculatePoints = (predicted, actual) => {
  const buckets = ["0-5", "6-10", "11+"];

  if (predicted === actual) return 10;

  const predictedIndex = buckets.indexOf(predicted);
  const actualIndex = buckets.indexOf(actual);

  if (
    predictedIndex !== -1 &&
    actualIndex !== -1 &&
    Math.abs(predictedIndex - actualIndex) === 1
  ) {
    return 3;
  }

  return 0;
};

// Calculate runs from only the latest over
const calculateOverRuns = async (innings, over, currentSeq) => {
  const recentBalls = await Ball.find({
    matchId: MATCH_ID,
    seq: { $lte: currentSeq }
  }).sort({ seq: -1 });

  let totalRuns = 0;

  for (const ball of recentBalls) {
    if (ball.innings !== innings || ball.over !== over) {
      break;
    }

    totalRuns += ball.runs + ball.extras;
  }

  return totalRuns;
};

// Score predictions for a completed over
const scoreOverPredictions = async (innings, overNumber, totalRuns) => {
  try {
    const actualBucket = getBucket(totalRuns);

    const predictions = await Prediction.find({
      matchId: MATCH_ID,
      innings,
      over: overNumber,
      result: "PENDING"
    });

    if (predictions.length === 0) {
      console.log(
        `No pending predictions for innings ${innings}, over ${overNumber}.`
      );
      return;
    }

    for (const prediction of predictions) {
      const points = calculatePoints(
        prediction.bucket,
        actualBucket
      );

      const result =
        points === 10
          ? "CORRECT"
          : points === 3
          ? "ADJACENT"
          : "INCORRECT";

      const updated = await Prediction.updateOne(
        {
          _id: prediction._id,
          result: "PENDING"
        },
        {
          $set: {
            points,
            result
          }
        }
      );

      if (updated.modifiedCount === 1) {
        await User.updateOne(
          { _id: prediction.userId },
          { $inc: { totalPoints: points } }
        );

        console.log(
          `Prediction scored: ${result} | ${points} points`
        );
      }
    }

    console.log(
      `Over ${overNumber} completed. Runs: ${totalRuns}. Actual bucket: ${actualBucket}`
    );
  } catch (error) {
    console.error("Prediction scoring error:", error.message);
  }
};

// Simulate one ball
export const simulateBall = async () => {
  if (simulationRunning) return;

  simulationRunning = true;

  try {
    const match = await Match.findOne({
      matchId: MATCH_ID
    });

    if (!match || match.status !== "LIVE") {
      stopSimulation();
      return;
    }

    const lastBall = await Ball.findOne({
      matchId: MATCH_ID
    }).sort({ seq: -1 });

    const seq = lastBall ? lastBall.seq + 1 : 1;

    const delivery = generateDelivery();

    const legalDelivery =
      delivery.extraType !== "wide" &&
      delivery.extraType !== "no-ball";

    const innings = match.currentInnings;
    const over = Math.floor(match.legalBalls / 6);
    const ballInOver = (match.legalBalls % 6) + 1;

    const battingTeam =
      innings === 1 ? match.teamA : match.teamB;

    const bowlingTeam =
      innings === 1 ? match.teamB : match.teamA;

    const totalRuns = delivery.runs + delivery.extras;

    let commentary;

    if (delivery.wicket) {
      commentary = `WICKET! ${battingTeam} loses a wicket.`;
    } else if (delivery.runs === 4) {
      commentary = `FOUR! ${battingTeam} hits a boundary.`;
    } else if (delivery.runs === 6) {
      commentary = `SIX! What a shot by ${battingTeam}!`;
    } else if (delivery.extraType !== "none") {
      commentary = `${delivery.extraType.toUpperCase()}! Extra run awarded.`;
    } else {
      commentary = `${delivery.runs} run(s) scored by ${battingTeam}.`;
    }

    // Save ball in MongoDB
    const savedBall = await Ball.create({
      matchId: MATCH_ID,
      seq,
      innings,
      over,
      ballInOver,
      battingTeam,
      bowlingTeam,
      runs: delivery.runs,
      extras: delivery.extras,
      extraType: delivery.extraType,
      wicket: delivery.wicket,
      wicketType: delivery.wicketType,
      legalDelivery,
      commentary
    });

    // Update match score
    match.runs += totalRuns;

    if (delivery.wicket) {
      match.wickets += 1;
    }

    if (legalDelivery) {
      match.legalBalls += 1;
    }

    // Score predictions after six legal balls
    const overCompleted =
      legalDelivery && match.legalBalls % 6 === 0;

    if (overCompleted) {
      const completedOverNumber = over + 1;

      const overRuns = await calculateOverRuns(
        innings,
        over,
        seq
      );

      await scoreOverPredictions(
        innings,
        completedOverNumber,
        overRuns
      );
    }

    // Handle innings completion
    const inningsCompleted =
      match.legalBalls >= MAX_LEGAL_BALLS ||
      match.wickets >= MAX_WICKETS;

    if (inningsCompleted) {
      if (innings === 1) {
        match.currentInnings = 2;
        match.runs = 0;
        match.wickets = 0;
        match.legalBalls = 0;

        console.log(
          "First innings completed. Second innings started!"
        );
      } else {
        match.status = "COMPLETED";

        console.log("Match completed!");
      }
    }

    await match.save();

    // Send delivery to connected clients
    broadcastBall(savedBall.toObject());

    console.log(
      `Ball ${seq}: ${commentary} | Score: ${match.runs}/${match.wickets}`
    );

    if (match.status === "COMPLETED") {
      stopSimulation();
    }
  } catch (error) {
    console.error("Simulation error:", error.message);
  } finally {
    simulationRunning = false;
  }
};

// Stop automatic simulation
export const stopSimulation = () => {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
    console.log("Live cricket simulation stopped.");
  }
};

// Start automatic simulation
export const startSimulation = () => {
  if (simulationInterval) {
    console.log("Simulation is already running.");
    return;
  }

  console.log("Live cricket simulation started!");

  simulationInterval = setInterval(
    simulateBall,
    BALL_INTERVAL
  );
};
