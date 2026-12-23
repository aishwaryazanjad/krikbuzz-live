
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

export const askMatch = async (req, res) => {
  try {
    const { question } = req.body;
    const matchId = req.params.id;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question.",
      });
    }

    const match = await Match.findOne({ matchId }).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const balls = await Ball.find({ matchId })
      .sort({ seq: -1 })
      .limit(20)
      .lean();

    const matchContext = {
      teams: `${match.teamA} vs ${match.teamB}`,
      status: match.status,
      innings: match.currentInnings,
      score: `${match.runs}/${match.wickets}`,
      legalBalls: match.legalBalls,
      recentDeliveries: balls.reverse().map((ball) => ({
        over: ball.over,
        ball: ball.ballInOver,
        runs: ball.runs,
        wicket: ball.wicket,
        commentary: ball.commentary,
      })),
    };

    const apiKey = process.env.GEMINI_API_KEY;
    const model =
      process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      return res.status(503).json({
        success: false,
        message: "AI service is not configured.",
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Krikbuzz Live's cricket match assistant.

Answer the user's question using ONLY the match information below.
If the information does not contain the answer, clearly say that
you do not have enough match data. Never invent scores or events.

MATCH DATA:
${JSON.stringify(matchContext)}

USER QUESTION:
${question.trim()}

Give a clear, friendly and concise answer.`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.3,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini Ask error:", response.status, errorText);

      return res.status(502).json({
        success: false,
        message: "AI could not answer right now.",
      });
    }

    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!answer) {
      throw new Error("Empty AI response");
    }

    return res.status(200).json({
      success: true,
      question: question.trim(),
      answer,
    });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to answer your question.",
    });
  }
};
