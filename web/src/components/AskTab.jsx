import { ASK_SUGGESTIONS } from "../hooks/useAskMatch.js";

export default function AskTab({
  ask,
  user,
  token,
  isOnline,
  onOpenAuth,
  compact = false,
  inputRef,
  signInRef
}) {
  const { question, setQuestion, asking, error, history, askQuestion } = ask;
  const inputId = compact ? "ask-floating-input" : "ask-input";

  function handleSubmit(e) {
    e.preventDefault();
    askQuestion(question);
  }

  if (!user || !token) {
    return (
      <div
        className={
          compact
            ? "p-5 text-center"
            : "rounded-xl border border-kb-border bg-kb-surface p-8 text-center"
        }
      >
        {!compact && <h2 className="text-base font-bold text-kb-text">Ask the Match</h2>}
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-kb-secondary">
          Ask factual questions about live scores, batters, bowlers, overs, and wickets. Every figure is computed directly from stored ball data.
        </p>
        <button
          ref={signInRef}
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded-lg bg-kb-accent px-5 py-2 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
        >
          Sign in to ask
        </button>
      </div>
    );
  }

  const formBlock = (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor={inputId} className="sr-only">
        Ask a question about the match
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={inputId}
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
          {asking ? "..." : compact ? "Send" : "Ask"}
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-kb-danger/40 bg-kb-danger-surface px-3 py-1.5 text-xs font-medium text-kb-danger"
        >
          {error}
        </p>
      )}
    </form>
  );

  const suggestionsBlock = (
    <div className="flex flex-wrap gap-1.5" aria-label="Suggested questions">
      {ASK_SUGGESTIONS.map((s) => (
        <button
          key={s}
          type="button"
          disabled={asking || !isOnline}
          onClick={() => askQuestion(s)}
          className="rounded-full border border-kb-border bg-kb-raised/70 px-2.5 py-1 text-[11px] font-medium text-kb-secondary transition-colors hover:border-kb-teal/60 hover:text-kb-teal disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
        >
          {s}
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-kb-border px-3.5 py-2.5">{suggestionsBlock}</div>

        <div className="max-h-64 min-h-[140px] flex-1 space-y-2 overflow-y-auto px-3.5 py-3">
          {history.length === 0 ? (
            <p className="py-6 text-center text-xs text-kb-secondary">
              Tap a suggestion or ask a match question below.
            </p>
          ) : (
            history.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-kb-border bg-kb-raised/60 p-3"
              >
                <p className="text-xs font-semibold text-kb-teal">{item.question}</p>
                <p className="mt-1 text-sm leading-snug text-kb-text">{item.answer}</p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">
                  {item.intent} · {item.source}
                </p>
              </article>
            ))
          )}
        </div>

        <div className="border-t border-kb-border bg-kb-bg/70 p-3">{formBlock}</div>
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

        <div className="mt-3.5">{formBlock}</div>
        <div className="mt-3.5">{suggestionsBlock}</div>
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
