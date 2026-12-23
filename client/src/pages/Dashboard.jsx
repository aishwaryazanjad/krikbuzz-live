
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  CircleDot,
  LogOut,
  Radio,
  Trophy
} from "lucide-react";

import API from "../services/api";
import Prediction from "../components/Prediction";
import Leaderboard from "../components/Leaderboard";
import Chat from "../components/Chat";
import AskMatch from "../components/AskMatch";

function Dashboard() {
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const lastSeq = useRef(0);

  useEffect(() => {
    let socket;
    let reconnectTimer;
    let isMounted = true;

    const fetchMatch = async () => {
      try {
        const response = await API.get("/matches/demo");

        if (isMounted) {
          setMatch(response.data.match);
        }
      } catch (err) {
        if (isMounted) {
          setError("Unable to load match details.");
        }
      }
    };

    const fetchBalls = async () => {
      try {
        const response = await API.get(
          "/matches/demo/balls?since=0"
        );

        if (isMounted) {
          const receivedBalls = response.data.balls || [];

          setBalls(receivedBalls);

          if (receivedBalls.length > 0) {
            lastSeq.current = Math.max(
              ...receivedBalls.map((ball) => ball.seq)
            );
          }
        }
      } catch (err) {
        if (isMounted) {
          setError("Unable to load ball commentary.");
        }
      }
    };

    const connectWebSocket = () => {
      if (!isMounted) return;

      socket = new WebSocket(
        `ws://localhost:5000/ws?matchId=demo&since=${lastSeq.current}`
      );

      socket.onopen = () => {
        if (isMounted) {
          setConnected(true);
          setError("");
        }
      };

      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type !== "ball") return;
          if (!isMounted || data.seq <= lastSeq.current) return;

          lastSeq.current = data.seq;

          setBalls((previousBalls) => {
            if (previousBalls.some((ball) => ball.seq === data.seq)) {
              return previousBalls;
            }

            return [...previousBalls, data].sort(
              (a, b) => a.seq - b.seq
            );
          });

          await fetchMatch();
        } catch (err) {
          console.error("WebSocket message error:", err);
        }
      };

      socket.onclose = () => {
        if (isMounted) {
          setConnected(false);

          reconnectTimer = setTimeout(() => {
            connectWebSocket();
          }, 3000);
        }
      };

      socket.onerror = () => {
        if (isMounted) {
          setConnected(false);
        }
      };
    };

    const initializeDashboard = async () => {
      await Promise.all([fetchMatch(), fetchBalls()]);

      if (isMounted) {
        setLoading(false);
        connectWebSocket();
      }
    };

    initializeDashboard();

    return () => {
      isMounted = false;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="text-center">
          <Activity className="animate-pulse mx-auto mb-3" size={36} />
          <p>Loading Krikbuzz Live...</p>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <p className="text-red-400 mb-4">
          {error || "Match details unavailable."}
        </p>

        <button
          onClick={() => window.location.reload()}
          className="bg-green-500 px-5 py-2 rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  const overs = Math.floor(match.legalBalls / 6);
  const remainingBalls = match.legalBalls % 6;
  const oversDisplay = `${overs}.${remainingBalls}`;

  const runRate =
    match.legalBalls > 0
      ? ((match.runs / match.legalBalls) * 6).toFixed(2)
      : "0.00";

  const nextOver = overs + 1;
  const latestBalls = [...balls].reverse();

  const user = JSON.parse(
    localStorage.getItem("user") || "{}"
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              <span className="text-green-400">KRIK</span>
              BUZZ LIVE
            </h1>

            <p className="text-xs text-slate-400">
              Live Cricket Intelligence Centre
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-green-400" : "bg-red-500"
                }`}
              />

              <span className="hidden sm:inline text-slate-300">
                {connected ? "Connected" : "Disconnected"}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-slate-800 hover:bg-red-600 px-3 py-2 rounded-lg text-sm transition"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">

        {/* MATCH TITLE */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {match.teamA} vs {match.teamB}
            </h2>

            <p className="text-sm text-slate-400">
              Demo Match • Innings {match.currentInnings}
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-semibold">
            <Radio
              size={17}
              className={
                match.status === "LIVE"
                  ? "text-red-400 animate-pulse"
                  : "text-slate-400"
              }
            />

            <span
              className={
                match.status === "LIVE"
                  ? "text-red-400"
                  : "text-slate-400"
              }
            >
              {match.status}
            </span>
          </div>
        </div>

        {/* SCOREBOARD */}
        <section className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-slate-400 text-sm">
                Current Innings
              </p>

              <h2 className="text-lg font-bold">
                {match.currentInnings === 1
                  ? match.teamA
                  : match.teamB}
              </h2>
            </div>

            <Trophy className="text-yellow-400" size={30} />
          </div>

          <div className="mb-6">
            <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight">
              {match.runs}/{match.wickets}
            </h1>

            <p className="text-slate-400 mt-2">
              Overs: {oversDisplay}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 rounded-xl p-4">
              <p className="text-xs text-slate-400">Run Rate</p>
              <p className="text-xl font-bold text-green-400">
                {runRate}
              </p>
            </div>

            <div className="bg-slate-950/70 rounded-xl p-4">
              <p className="text-xs text-slate-400">Legal Balls</p>
              <p className="text-xl font-bold">
                {match.legalBalls}
              </p>
            </div>

            <div className="bg-slate-950/70 rounded-xl p-4">
              <p className="text-xs text-slate-400">Wickets</p>
              <p className="text-xl font-bold">
                {match.wickets}
              </p>
            </div>

            <div className="bg-slate-950/70 rounded-xl p-4">
              <p className="text-xs text-slate-400">Deliveries</p>
              <p className="text-xl font-bold">
                {balls.length}
              </p>
            </div>
          </div>
        </section>

        {/* PREDICTION */}
        {match.status === "LIVE" && (
          <Prediction
            matchId="demo"
            innings={match.currentInnings}
            over={nextOver}
          />
        )}

        {/* ASK THE MATCH AI */}
        <AskMatch matchId="demo" />

        {/* LIVE STATUS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="bg-green-500/10 p-3 rounded-lg">
              <Activity className="text-green-400" />
            </div>

            <div>
              <p className="text-slate-400 text-sm">
                Live Connection
              </p>

              <p className="font-semibold">
                {connected ? "WebSocket Active" : "Reconnecting..."}
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <CircleDot className="text-blue-400" />
            </div>

            <div>
              <p className="text-slate-400 text-sm">
                Match Status
              </p>

              <p className="font-semibold">
                {match.status}
              </p>
            </div>
          </div>
        </section>

        {/* LEADERBOARD */}
        <Leaderboard />

        {/* FAN CHAT */}
        <Chat matchId="demo" />

        {/* BALL BY BALL COMMENTARY */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="text-xl font-bold">
                Ball-by-Ball Commentary
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                Real-time delivery updates
              </p>
            </div>

            <span className="text-xs bg-green-500/10 text-green-400 px-3 py-1 rounded-full">
              LIVE FEED
            </span>
          </div>

          {latestBalls.length === 0 ? (
            <p className="text-slate-400 text-center py-8">
              Waiting for deliveries...
            </p>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {latestBalls.map((ball) => (
                <div
                  key={ball.seq}
                  className="bg-slate-950 rounded-xl p-4 border border-slate-800"
                >
                  <div className="flex justify-between items-center gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold">
                        {ball.runs + ball.extras}
                      </span>

                      <div>
                        <p className="font-semibold text-sm">
                          Innings {ball.innings} • Over {ball.over}.{ball.ballInOver}
                        </p>

                        <p className="text-xs text-slate-400">
                          {ball.battingTeam || "Match delivery"}
                        </p>
                      </div>
                    </div>

                    {ball.wicket && (
                      <span className="text-red-400 text-xs font-bold">
                        WICKET
                      </span>
                    )}

                    {ball.extraType && ball.extraType !== "none" && (
                      <span className="text-yellow-400 text-xs font-bold">
                        {ball.extraType.toUpperCase()}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-300 mt-3">
                    {ball.commentary || "Delivery recorded."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="text-center text-slate-500 text-xs py-5">
          Krikbuzz Live • Powered by React, Node.js, MongoDB and WebSockets

          {user.username && (
            <p className="mt-1">
              Logged in as {user.username}
            </p>
          )}
        </footer>

      </main>
    </div>
  );
}

export default Dashboard;
