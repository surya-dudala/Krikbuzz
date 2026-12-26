import { useCallback, useState } from "react";
import { apiRequest } from "../api/client.js";

export const ASK_SUGGESTIONS = [
  "What is the score?",
  "Who is the top scorer?",
  "Top wicket-taker?",
  "Last over",
  "Required rate",
  "Recent wickets"
];

export function useAskMatch(matchId = "demo", token) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  const askQuestion = useCallback(
    async (raw) => {
      const q = String(raw || "").trim();
      if (!q || !token) return;
      setError("");
      setAsking(true);
      try {
        const res = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
          method: "POST",
          token,
          body: { question: q }
        });
        setHistory((prev) => [
          {
            id: Date.now() + Math.random(),
            question: q,
            answer: res.answer,
            intent: res.intent,
            source: res.source
          },
          ...prev
        ]);
        setQuestion("");
      } catch (err) {
        setError(err.message || "Could not answer right now");
      } finally {
        setAsking(false);
      }
    },
    [matchId, token]
  );

  return {
    question,
    setQuestion,
    asking,
    error,
    history,
    askQuestion
  };
}
