
import { WebSocketServer, WebSocket } from "ws";
import Ball from "../models/Ball.js";

let wss;

export const setupWebSocket = (server) => {
  wss = new WebSocketServer({
    server,
    path: "/ws"
  });

  console.log("WebSocket server initialized!");

  wss.on("connection", async (socket, req) => {
    const url = new URL(req.url, "http://localhost");

    const matchId = url.searchParams.get("matchId") || "demo";
    const since = Number(url.searchParams.get("since") || 0);

    if (!Number.isInteger(since) || since < 0) {
      socket.close(1008, "Invalid sequence number");
      return;
    }

    socket.matchId = matchId;
    socket.lastSent = since;
    socket.readyForLive = false;
    socket.pendingBalls = [];

    console.log(`WebSocket connected: ${matchId}`);

    const sendBall = (ball) => {
      if (socket.readyState !== WebSocket.OPEN) return;
      if (ball.seq <= socket.lastSent) return;

      socket.send(JSON.stringify({
        type: "ball",
        ...ball
      }));

      socket.lastSent = ball.seq;
    };

    try {
      // Replay previously missed deliveries
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      }).sort({ seq: 1 }).lean();

      for (const ball of missedBalls) {
        sendBall(ball);
      }

      // Send deliveries queued during replay
      socket.pendingBalls.sort((a, b) => a.seq - b.seq);

      for (const ball of socket.pendingBalls) {
        sendBall(ball);
      }

      socket.pendingBalls = [];
      socket.readyForLive = true;

    } catch (error) {
      console.error("Replay error:", error.message);
      socket.close(1011, "Replay failed");
      return;
    }

    socket.on("close", () => {
      console.log(`WebSocket disconnected: ${matchId}`);
    });

    socket.on("error", (error) => {
      console.error("WebSocket error:", error.message);
    });
  });

  return wss;
};

// Broadcast delivery to matching clients
export const broadcastBall = (ball) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (
      client.readyState !== WebSocket.OPEN ||
      client.matchId !== ball.matchId
    ) {
      return;
    }

    if (!client.readyForLive) {
      client.pendingBalls.push(ball);
      return;
    }

    if (ball.seq > client.lastSent) {
      client.send(JSON.stringify({
        type: "ball",
        ...ball
      }));

      client.lastSent = ball.seq;
    }
  });
};
