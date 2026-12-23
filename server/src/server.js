
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

import { protect } from "./middleware/authMiddleware.js";

import { ensureDemoMatch } from "./controllers/demoController.js";
import { startSimulation } from "./services/simulationService.js";
import { setupWebSocket } from "./websocket/wsServer.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Krikbuzz Live API is running"
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected user profile
app.get("/api/auth/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Authentication successful!",
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// Match routes
app.use("/api/matches", matchRoutes);

// Leaderboard routes
app.use("/api/leaderboard", leaderboardRoutes);

// Chat routes
app.use("/api/chat", chatRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

// HTTP and WebSocket server
const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);

setupWebSocket(httpServer);

// Start server
const startServer = async () => {
  try {
    await connectDB();

    await ensureDemoMatch();

    httpServer.listen(PORT, () => {
      console.log(`Krikbuzz Live server running on port ${PORT}`);
      console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);

      startSimulation();
    });

  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
