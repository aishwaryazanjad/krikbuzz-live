
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    seq: {
      type: Number,
      required: true,
    },

    innings: {
      type: Number,
      required: true,
      default: 1,
    },

    over: {
      type: Number,
      required: true,
    },

    ballInOver: {
      type: Number,
      required: true,
    },

    battingTeam: {
      type: String,
      required: true,
    },

    bowlingTeam: {
      type: String,
      required: true,
    },

    runs: {
      type: Number,
      default: 0,
    },

    extras: {
      type: Number,
      default: 0,
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none",
    },

    wicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
      default: null,
    },

    legalDelivery: {
      type: Boolean,
      default: true,
    },

    commentary: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Every ball must have a unique sequence number per match.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;
