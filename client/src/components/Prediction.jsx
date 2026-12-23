
import { useState } from "react";
import API from "../services/api";

function Prediction({ matchId = "demo", innings, over }) {
  const [bucket, setBucket] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submitPrediction = async () => {
    if (!bucket) {
      setError("Please select a prediction.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await API.post(
        `/matches/${matchId}/predictions`,
        { innings, over, bucket }
      );

      setMessage(response.data.message);
      setBucket("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit prediction."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
      <h2 className="text-xl font-bold text-white mb-2">
        Predict the Over
      </h2>

      <p className="text-slate-400 text-sm mb-4">
        Predict the total runs for over {over}.
      </p>

      <div className="grid grid-cols-3 gap-3">
        {["0-5", "6-10", "11+"].map((option) => (
          <button
            key={option}
            onClick={() => setBucket(option)}
            className={`rounded-xl p-3 border font-semibold ${
              bucket === option
                ? "bg-green-500 text-white border-green-400"
                : "bg-slate-800 text-slate-300 border-slate-700"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      <button
        onClick={submitPrediction}
        disabled={loading || !innings || over === undefined}
        className="w-full mt-4 bg-green-500 hover:bg-green-600
        text-white font-bold py-3 rounded-xl disabled:opacity-50"
      >
        {loading ? "Submitting..." : "Submit Prediction"}
      </button>

      {message && (
        <p className="text-green-400 mt-3 text-sm">{message}</p>
      )}

      {error && (
        <p className="text-red-400 mt-3 text-sm">{error}</p>
      )}
    </div>
  );
}

export default Prediction;
