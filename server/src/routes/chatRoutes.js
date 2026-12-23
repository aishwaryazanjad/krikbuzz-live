
import express from "express";
import rateLimit from "express-rate-limit";

import {
  getMessages,
  sendMessage
} from "../controllers/chatController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Chat spam protection: 5 messages per 10 seconds
const chatLimiter = rateLimit({
  windowMs: 10 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages. Please wait 10 seconds before sending again."
  }
});

// Get messages
router.get("/:id", getMessages);

// Send message with authentication and rate limiting
router.post("/:id", protect, chatLimiter, sendMessage);

export default router;
