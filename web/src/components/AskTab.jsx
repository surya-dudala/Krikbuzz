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
      <div className="rounded-2xl border border-purple-400/35 bg-gradient-to-br from-slate-900/85 via-purple-950/45 to-slate-900/85 p-7 text-center shadow-lg shadow-black/30">
        <h2 className="text-base font-black text-white">Ask the Match</h2>
        <p className="mt-1.5 text-xs text-indigo-100/80">
          Ask factual questions about live scores, batters, bowlers, overs, and wickets. Every number is computed straight from stored ball data.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded-xl bg-gradient-to-r from-purple-500 via-violet-500 to-blue-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-600/25 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
        >
          Sign in to ask
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-purple-400/30 bg-slate-900/75 p-4 shadow-lg shadow-black/30 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black text-purple-100">Ask the Match</h2>
          <span className="text-[11px] text-indigo-200/70">10 questions / min · Code-computed stats</span>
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
              className="min-w-0 flex-1 rounded-xl border border-indigo-400/40 bg-slate-950/90 px-3 py-2 text-sm text-white placeholder-indigo-300/45 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/40 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={asking || !isOnline || !question.trim()}
              className="shrink-0 rounded-xl bg-gradient-to-r from-purple-500 via-violet-500 to-blue-500 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-purple-600/25 hover:brightness-110 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200"
            >
              {asking ? "..." : "Ask"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-rose-200">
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
              className="rounded-full border border-purple-400/35 bg-purple-950/40 px-3 py-1.5 text-[11px] font-semibold text-purple-100 hover:border-purple-300 hover:bg-purple-500/25 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Answers" className="space-y-2.5">
        {history.length === 0 ? (
          <div className="rounded-2xl border border-indigo-500/25 bg-slate-900/50 p-7 text-center text-xs text-indigo-200/70">
            Tap a suggestion or ask a question above.
          </div>
        ) : (
          history.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-purple-400/30 bg-gradient-to-br from-slate-900/85 to-purple-950/35 p-4 shadow-md shadow-black/25"
            >
              <p className="text-xs font-bold text-purple-200">Q: {item.question}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-white">{item.answer}</p>
              <p className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200/90">
                <span>{item.intent}</span>
                <span aria-hidden="true">·</span>
                <span>{item.source}</span>
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
