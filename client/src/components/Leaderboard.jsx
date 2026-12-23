
import { useEffect, useState } from "react";
import { Trophy, Medal, Award, RefreshCw } from "lucide-react";
import API from "../services/api";

function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/leaderboard");

      setPlayers(response.data.leaderboard || []);

      if (localStorage.getItem("token")) {
        try {
          const rankResponse = await API.get(
            "/leaderboard/my-rank"
          );
          setMyRank(rankResponse.data);
        } catch {
          setMyRank(null);
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load leaderboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy className="text-yellow-400" />;
    if (rank === 2) return <Medal className="text-slate-300" />;
    if (rank === 3) return <Award className="text-orange-400" />;
    return <span className="text-slate-400 font-bold">#{rank}</span>;
  };

  if (loading) {
    return (
      <div className="bg-slate-900 rounded-2xl p-6 text-center text-slate-300">
        Loading leaderboard...
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Trophy className="text-yellow-400" />
            Leaderboard
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Top cricket predictors
          </p>
        </div>

        <button
          onClick={fetchLeaderboard}
          className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
          aria-label="Refresh leaderboard"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <p className="text-red-400 text-sm mb-4">{error}</p>
      )}

      {myRank && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-5">
          <p className="text-green-400 text-sm font-semibold">
            Your Ranking
          </p>
          <div className="flex justify-between items-center mt-2">
            <span className="text-white font-bold">
              {myRank.username}
            </span>
            <span className="text-green-400 font-bold">
              #{myRank.rank}
            </span>
          </div>
          <p className="text-slate-300 text-sm mt-1">
            {myRank.totalPoints} points · {myRank.correctPredictions} correct predictions
          </p>
        </div>
      )}

      {players.length === 0 ? (
        <p className="text-slate-400 text-center py-6">
          No players available yet.
        </p>
      ) : (
        <div className="space-y-3">
          {players.map((player) => (
            <div
              key={player.userId}
              className="flex items-center justify-between bg-slate-800 rounded-xl p-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-700">
                  {getRankIcon(player.rank)}
                </div>

                <div>
                  <p className="text-white font-semibold">
                    {player.username}
                  </p>
                  <p className="text-slate-400 text-xs">
                    {player.correctPredictions} correct predictions
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-green-400 font-bold">
                  {player.totalPoints}
                </p>
                <p className="text-slate-500 text-xs">
                  points
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
