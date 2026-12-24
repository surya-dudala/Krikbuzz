import BallBadge from "./BallBadge.jsx";

function getRowHighlight(ball) {
  if (ball.isWicket) return "border-rose-500/50 bg-rose-950/35";
  if (ball.runsBat === 6) return "border-amber-400/50 bg-amber-950/30";
  if (ball.runsBat === 4) return "border-sky-500/50 bg-sky-950/30";
  return "border-slate-800 bg-slate-900/70";
}

function getTag(ball) {
  if (ball.isWicket) {
    return <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">Wicket</span>;
  }
  if (ball.runsBat === 6) {
    return <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">Six</span>;
  }
  if (ball.runsBat === 4) {
    return <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-300">Four</span>;
  }
  return null;
}

export default function LiveTab({ scorecard, balls, loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-20 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-900" />
      </div>
    );
  }

  if (error && balls.length === 0) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
        <p className="text-sm font-semibold text-rose-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
        >
          Retry
        </button>
      </div>
    );
  }

  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const striker = inn?.batters.find((b) => b.name === inn.currentStriker);
  const nonStriker = inn?.batters.find((b) => b.name === inn.currentNonStriker);
  const bowler = inn?.bowlers.find((bw) => bw.name === inn.currentBowler);

  const recentFeed = [...balls].reverse();
  const latestOverStrip = balls.slice(-12);

  return (
    <div className="space-y-4">
      {/* Crease & bowler card */}
      {inn && (striker || nonStriker || bowler) && (
        <section
          aria-label="Current batters and bowler"
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              At the crease
            </h2>
            <div className="mt-2 space-y-1.5 text-sm">
              {[striker, nonStriker].filter(Boolean).map((b, idx) => (
                <div key={b.name} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-white">
                    {b.name}
                    {idx === 0 && <span className="ml-1 text-emerald-400" aria-label="on strike">*</span>}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-slate-300">
                    <strong className="text-sm text-white">{b.runs}</strong> ({b.balls})
                    <span className="ml-2 text-slate-500">SR {b.strikeRate.toFixed(0)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {bowler && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current bowler
              </h2>
              <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-white">{bowler.name}</span>
                <span className="shrink-0 tabular-nums text-xs text-slate-300">
                  <strong className="text-sm text-white">
                    {bowler.wickets}/{bowler.runs}
                  </strong>{" "}
                  ({bowler.overs})
                  <span className="ml-2 text-slate-500">ECO {bowler.economy.toFixed(1)}</span>
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Recent balls strip */}
      {latestOverStrip.length > 0 && (
        <section
          aria-label="Recent deliveries"
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Recent balls
          </p>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {latestOverStrip.map((ball) => (
              <BallBadge key={ball.seq} ball={ball} size="sm" />
            ))}
          </div>
        </section>
      )}

      {/* Ball-by-ball commentary feed */}
      <section aria-label="Ball by ball commentary" className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Commentary Feed
          </h2>
          <span className="text-[11px] text-slate-500">
            Showing latest {recentFeed.length} deliveries
          </span>
        </div>

        {recentFeed.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
            Waiting for the next delivery...
          </div>
        ) : (
          <ol className="space-y-2">
            {recentFeed.map((ball) => (
              <li
                key={ball.seq}
                className={`rounded-xl border p-3 transition-colors ${getRowHighlight(ball)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                    <span className="text-[11px] font-bold tabular-nums text-slate-400">
                      {ball.over - 1}.{ball.ballInOver}
                    </span>
                    <BallBadge ball={ball} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-300">
                        {ball.bowler} to {ball.batsman}
                      </span>
                      {getTag(ball)}
                      {ball.commentarySource === "ai" && (
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1 py-0.5 text-[9px] font-semibold uppercase text-emerald-300">
                          AI
                        </span>
                      )}
                      <span className="ml-auto text-[10px] tabular-nums text-slate-500">
                        #{ball.seq}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-100">
                      {ball.commentary}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
