import { useState } from "react";
import { apiRequest } from "../api/client.js";

const SUGGESTIONS = [
  "What is the score?",
  "Who is the top scorer?",
  "Top wicket-taker?",
  "Last over",
  "Required rate",
  "Recent wickets"
];

export default function AskTab({ matchId = "demo", token, user, isOnline, onOpenAuth }) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  async function askQuestion(raw) {
    const q = raw.trim();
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
  }

  function handleSubmit(e) {
    e.preventDefault();
    askQuestion(question);
  }

  if (!user || !token) {
    return (
      <div className="rounded-lg border border-neutral-700 bg-[#0e1014] p-6 text-center">
        <h2 className="text-sm font-bold text-white">Ask the Match</h2>
        <p className="mt-1.5 text-xs text-neutral-200">
          Ask factual questions about live scores, batters, bowlers, overs, and wickets. Every number is computed from stored ball data.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded border border-emerald-500 bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          Sign in to ask
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-neutral-700 bg-[#0e1014] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white">Ask the Match</h2>
          <span className="text-[11px] text-neutral-300">10 questions / min · Verified stats</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-2">
          <label htmlFor="ask-input" className="sr-only">
            Ask a question about the match
          </label>
          <div className="flex gap-2">
            <input
              id="ask-input"
              type="text"
              maxLength={300}
              value={question}
              disabled={asking || !isOnline}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={isOnline ? "e.g. Who is the top scorer?" : "Offline"}
              className="min-w-0 flex-1 rounded border border-neutral-600 bg-[#050506] px-3 py-2 text-sm text-white placeholder-neutral-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={asking || !isOnline || !question.trim()}
              className="shrink-0 rounded border border-emerald-500 bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              {asking ? "..." : "Ask"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          )}
        </form>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Suggested questions">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={asking || !isOnline}
              onClick={() => askQuestion(s)}
              className="rounded border border-neutral-600 bg-[#050506] px-2.5 py-1 text-[11px] font-medium text-neutral-100 hover:border-emerald-500 hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Answers" className="space-y-2">
        {history.length === 0 ? (
          <div className="rounded-lg border border-neutral-700 bg-[#0e1014] p-6 text-center text-xs text-neutral-200">
            Select a suggestion or enter a question above.
          </div>
        ) : (
          history.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-neutral-700 bg-[#0e1014] p-3.5"
            >
              <p className="text-xs font-semibold text-emerald-400">{item.question}</p>
              <p className="mt-1 text-sm leading-relaxed text-white">{item.answer}</p>
              <p className="mt-2 text-[10px] uppercase tracking-wider text-neutral-300">
                {item.intent} · {item.source}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
