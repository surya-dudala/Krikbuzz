import BallBadge from "./BallBadge.jsx";
import ThisOverCard from "./ThisOverCard.jsx";

function getRowHighlight(ball) {
  if (ball.isWicket) return "border-rose-500/50 bg-rose-950/35";
  if (ball.runsBat === 6) return "border-amber-400/50 bg-amber-950/30";
  if (ball.runsBat === 4) return "border-sky-500/50 bg-sky-950/30";
  return "border-slate-800/90 bg-slate-900/80";
}

function getTag(ball) {
  if (ball.isWicket) {
    return <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-200">Wicket</span>;
  }
  if (ball.runsBat === 6) {
    return <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">Six</span>;
  }
  if (ball.runsBat === 4) {
    return <span className="rounded bg-sky-500/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-200">Four</span>;
  }
  return null;
}

function EventBanner({ ball }) {
  if (!ball) return null;
  if (ball.isWicket) {
    return (
      <div
        key={ball.seq}
        className="kb-anim-wicket rounded-2xl border border-rose-400/60 bg-gradient-to-r from-rose-950 via-rose-900/70 to-slate-900 px-4 py-3"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-rose-300">
            WICKET!
          </span>
          <span className="text-[11px] font-semibold tabular-nums text-rose-200">
            {ball.over - 1}.{ball.ballInOver} ov
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold text-white">{ball.commentary}</p>
      </div>
    );
  }
  if (ball.runsBat === 6) {
    return (
      <div
        key={ball.seq}
        className="kb-anim-six rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-950/90 via-amber-900/50 to-slate-900 px-4 py-3"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-amber-300">
            MAXIMUM · SIX!
          </span>
          <span className="text-[11px] font-semibold tabular-nums text-amber-200">
            +6 runs
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold text-white">{ball.commentary}</p>
      </div>
    );
  }
  if (ball.runsBat === 4) {
    return (
      <div
        key={ball.seq}
        className="kb-anim-four rounded-2xl border border-sky-400/60 bg-gradient-to-r from-sky-950/90 via-sky-900/50 to-slate-900 px-4 py-3"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-sky-300">
            BOUNDARY · FOUR!
          </span>
          <span className="text-[11px] font-semibold tabular-nums text-sky-200">
            +4 runs
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold text-white">{ball.commentary}</p>
      </div>
    );
  }
  return null;
}

export default function LiveTab({ scorecard, balls, loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-20 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-16 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  if (error && balls.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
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

  const latestBall = balls.length > 0 ? balls[balls.length - 1] : null;
  const recentFeed = [...balls].reverse();

  return (
    <div className="space-y-4">
      {/* Broadcast animation banner for latest FOUR / SIX / WICKET */}
      <EventBanner ball={latestBall} />

      {/* Mobile "This Over" card (on desktop it also lives cleanly in the right sidebar) */}
      <div className="lg:hidden">
        <ThisOverCard balls={balls} />
      </div>

      {/* Crease & bowler card */}
      {inn && (striker || nonStriker || bowler) && (
        <section
          aria-label="Current batters and bowler"
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/85 p-3.5 shadow-lg shadow-black/25">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              At the crease
            </h2>
            <div className="mt-2.5 space-y-2 text-sm">
              {[striker, nonStriker].filter(Boolean).map((b, idx) => (
                <div
                  key={b.name}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${
                    idx === 0 ? "bg-emerald-500/10 border border-emerald-500/25" : "bg-slate-950/40"
                  }`}
                >
                  <span className="truncate font-semibold text-white">
                    {b.name}
                    {idx === 0 && (
                      <span className="ml-1 text-emerald-400 font-black" aria-label="on strike">
                        *
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-slate-300">
                    <strong className="text-sm font-extrabold text-white">{b.runs}</strong> ({b.balls})
                    <span className="ml-2 text-slate-400">SR {b.strikeRate.toFixed(0)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {bowler && (
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/85 p-3.5 shadow-lg shadow-black/25">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Current bowler
              </h2>
              <div className="mt-2.5 rounded-lg bg-slate-950/40 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-semibold text-white">{bowler.name}</span>
                  <span className="shrink-0 tabular-nums text-xs text-slate-300">
                    <strong className="text-sm font-extrabold text-rose-300">
                      {bowler.wickets}/{bowler.runs}
                    </strong>{" "}
                    ({bowler.overs})
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-slate-400">
                  <span>Economy <strong className="text-slate-200">{bowler.economy.toFixed(2)}</strong></span>
                  <span>WD {bowler.wides} · NB {bowler.noballs}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Ball-by-ball commentary feed */}
      <section aria-label="Ball by ball commentary" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Commentary Feed
          </h2>
          <span className="text-[11px] text-slate-500">
            Latest {recentFeed.length} balls
          </span>
        </div>

        {recentFeed.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Waiting for the next delivery...
          </div>
        ) : (
          <ol className="space-y-2">
            {recentFeed.map((ball, idx) => (
              <li
                key={ball.seq}
                className={`rounded-2xl border p-3.5 transition-colors shadow-sm shadow-black/20 ${getRowHighlight(ball)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-center gap-1">
                    <span className="text-[11px] font-bold tabular-nums text-slate-400">
                      {ball.over - 1}.{ball.ballInOver}
                    </span>
                    <BallBadge ball={ball} animate={idx === 0} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-300">
                        {ball.bowler} to {ball.batsman}
                      </span>
                      {getTag(ball)}
                      {ball.commentarySource === "ai" && (
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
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
