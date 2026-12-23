
import { useState } from "react";
import { Sparkles, Send } from "lucide-react";
import API from "../services/api";

export default function AskMatch({ matchId = "demo" }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const response = await API.post(
        `/matches/${matchId}/ask`,
        { question }
      );

      setAnswer(response.data.answer);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to get an answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="text-purple-400" />
        <h2 className="text-xl font-bold text-white">
          Ask the Match AI
        </h2>
      </div>

      <p className="text-sm text-slate-400">
        Ask questions about the current match and recent deliveries.
      </p>

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What is the current score?"
          className="min-w-0 flex-1 bg-slate-800 text-white border border-slate-700 rounded-lg px-3 py-3 outline-none focus:border-purple-400"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-4 rounded-lg flex items-center gap-2"
        >
          <Send size={16} />
          {loading ? "Thinking..." : "Ask"}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      {answer && (
        <div className="bg-slate-800 rounded-xl p-4">
          <p className="text-xs text-purple-300 font-semibold mb-2">
            AI ANSWER
          </p>
          <p className="text-white text-sm leading-6 whitespace-pre-wrap">
            {answer}
          </p>
        </div>
      )}
    </section>
  );
}
