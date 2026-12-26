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
      <div className="rounded-lg border border-kb-border bg-kb-surface p-6 text-center">
        <h2 className="text-sm font-bold text-kb-text">Ask the Match</h2>
        <p className="mt-1.5 text-xs text-kb-secondary">
          Ask factual questions about live scores, batters, bowlers, overs, and wickets. Every number is computed from stored ball data.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded border border-kb-accent-border bg-kb-accent px-4 py-2 text-xs font-semibold text-kb-on-accent hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
        >
          Sign in to ask
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-kb-border bg-kb-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-kb-text">Ask the Match</h2>
          <span className="text-[11px] text-kb-muted">10 questions / min · Verified stats</span>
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
              className="min-w-0 flex-1 rounded border border-kb-border-strong bg-kb-input px-3 py-2 text-sm text-kb-text placeholder-kb-muted focus:border-kb-accent-border focus:outline-none focus:ring-1 focus:ring-kb-accent-border disabled:cursor-not-allowed disabled:bg-kb-raised disabled:text-kb-muted"
            />
            <button
              type="submit"
              disabled={asking || !isOnline || !question.trim()}
              className="shrink-0 rounded border border-kb-accent-border bg-kb-accent px-4 py-2 text-xs font-semibold text-kb-on-accent hover:bg-kb-accent-hover disabled:cursor-not-allowed disabled:border-kb-border disabled:bg-kb-raised disabled:text-kb-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
            >
              {asking ? "..." : "Ask"}
            </button>
          </div>
          {error && (
            <p role="alert" className="rounded border border-kb-danger-border bg-kb-danger-surface px-3 py-1.5 text-xs text-kb-danger-text">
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
              className="rounded border border-kb-border-strong bg-kb-input px-2.5 py-1 text-[11px] font-medium text-kb-secondary hover:border-kb-accent-border hover:text-kb-text disabled:cursor-not-allowed disabled:border-kb-border disabled:bg-kb-raised disabled:text-kb-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Answers" className="space-y-2">
        {history.length === 0 ? (
          <div className="rounded-lg border border-kb-border bg-kb-surface p-6 text-center text-xs text-kb-secondary">
            Select a suggestion or enter a question above.
          </div>
        ) : (
          history.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-kb-border bg-kb-surface p-3.5"
            >
              <p className="text-xs font-semibold text-kb-accent-text">{item.question}</p>
              <p className="mt-1 text-sm leading-relaxed text-kb-text">{item.answer}</p>
              <p className="mt-2 text-[10px] uppercase tracking-wider text-kb-muted">
                {item.intent} · {item.source}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
