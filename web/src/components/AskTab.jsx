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
      <div className="rounded-xl border border-kb-border bg-kb-surface p-8 text-center">
        <h2 className="text-base font-bold text-kb-text">Ask the Match</h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-kb-secondary">
          Ask factual questions about live scores, batters, bowlers, overs, and wickets. Every figure is computed directly from stored ball data.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 rounded-lg bg-kb-accent px-5 py-2 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
        >
          Sign in to ask
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-kb-border bg-kb-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-kb-text">Ask the Match</h2>
          <span className="text-[11px] text-kb-secondary">10 questions / min · Verified stats</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-2">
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
              className="min-w-0 flex-1 rounded-lg border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text placeholder-kb-secondary focus:border-kb-accent focus:outline-none focus:ring-1 focus:ring-kb-accent disabled:cursor-not-allowed disabled:bg-kb-raised disabled:text-kb-secondary"
            />
            <button
              type="submit"
              disabled={asking || !isOnline || !question.trim()}
              className="shrink-0 rounded-lg bg-kb-accent px-4 py-2 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover disabled:cursor-not-allowed disabled:bg-kb-raised disabled:text-kb-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
            >
              {asking ? "..." : "Ask"}
            </button>
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-kb-danger/40 bg-kb-danger-surface px-3 py-1.5 text-xs font-medium text-kb-danger">
              {error}
            </p>
          )}
        </form>

        <div className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Suggested questions">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={asking || !isOnline}
              onClick={() => askQuestion(s)}
              className="rounded-full border border-kb-border bg-kb-raised/70 px-3 py-1 text-[11px] font-medium text-kb-secondary transition-colors hover:border-kb-teal/60 hover:text-kb-teal disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Answers" className="space-y-2.5">
        {history.length === 0 ? (
          <div className="rounded-xl border border-kb-border bg-kb-surface p-8 text-center text-xs text-kb-secondary">
            Select a suggestion or enter a match question above.
          </div>
        ) : (
          history.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-kb-border bg-kb-surface p-4"
            >
              <p className="text-xs font-semibold text-kb-teal">{item.question}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-kb-text">{item.answer}</p>
              <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">
                {item.intent} · {item.source}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
