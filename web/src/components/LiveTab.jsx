import BallBadge from "./BallBadge.jsx";
import ThisOverCard from "./ThisOverCard.jsx";

function getRowHighlight(ball) {
  if (ball.isWicket) return "border-red-500/60 bg-gradient-to-r from-red-950/60 to-slate-900/80";
  if (ball.runsBat === 6) return "border-purple-400/60 bg-gradient-to-r from-purple-950/60 to-slate-900/80";
  if (ball.runsBat === 4) return "border-emerald-400/55 bg-gradient-to-r from-emerald-950/55 to-slate-900/80";
  if (ball.extraType === "wide" || ball.extraType === "noball") {
    return "border-amber-400/40 bg-gradient-to-r from-amber-950/35 to-slate-900/80";
  }
  return "border-indigo-500/25 bg-slate-900/75";
}

function getTag(ball) {
  if (ball.isWicket) {
    return <span className="rounded-full bg-red-500/25 border border-red-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-red-200">Wicket</span>;
  }
  if (ball.runsBat === 6) {
    return <span className="rounded-full bg-purple-500/30 border border-purple-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-purple-200">Six</span>;
  }
  if (ball.runsBat === 4) {
    return <span className="rounded-full bg-emerald-500/25 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-200">Four</span>;
  }
  if (ball.extraType === "wide" || ball.extraType === "noball") {
    return <span className="rounded-full bg-amber-500/25 border border-amber-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-200">{ball.extraType === "wide" ? "Wide" : "No Ball"}</span>;
  }
  return null;
}

function EventBanner({ ball }) {
  if (!ball) return null;
  if (ball.isWicket) {
    return (
      <div
        key={ball.seq}
        className="kb-anim-wicket rounded-2xl border border-red-400/70 bg-gradient-to-r from-red-600/85 via-rose-700/80 to-slate-900/90 px-4 py-3 shadow-lg shadow-red-600/25"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-white">
            WICKET!
          </span>
          <span className="rounded-full bg-slate-950/35 px-2 py-0.5 text-[11px] font-bold tabular-nums text-red-100">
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
        className="kb-anim-six rounded-2xl border border-purple-300/70 bg-gradient-to-r from-purple-600/85 via-fuchsia-600/75 to-indigo-900/90 px-4 py-3 shadow-lg shadow-purple-600/30"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-white">
            MAXIMUM · SIX!
          </span>
          <span className="rounded-full bg-slate-950/35 px-2 py-0.5 text-[11px] font-bold tabular-nums text-purple-100">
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
        className="kb-anim-four rounded-2xl border border-emerald-300/70 bg-gradient-to-r from-emerald-500/85 via-green-600/75 to-teal-900/90 px-4 py-3 shadow-lg shadow-emerald-600/25"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-white">
            BOUNDARY · FOUR!
          </span>
          <span className="rounded-full bg-slate-950/35 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-100">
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
        <div className="h-24 animate-pulse rounded-2xl bg-indigo-950/50" />
        <div className="h-20 animate-pulse rounded-2xl bg-indigo-950/50" />
        <div className="h-16 animate-pulse rounded-2xl bg-indigo-950/50" />
      </div>
    );
  }

  if (error && balls.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/50 bg-rose-950/40 p-5 text-center">
        <p className="text-sm font-semibold text-rose-100">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-gradient-to-r from-rose-500 to-red-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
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
      <EventBanner ball={latestBall} />

      <div className="lg:hidden">
        <ThisOverCard balls={balls} />
      </div>

      {inn && (striker || nonStriker || bowler) && (
        <section
          aria-label="Current batters and bowler"
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="rounded-2xl border border-indigo-500/30 bg-slate-900/75 p-3.5 shadow-lg shadow-black/30 backdrop-blur">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
              At the crease
            </h2>
            <div className="mt-2.5 space-y-2 text-sm">
              {[striker, nonStriker].filter(Boolean).map((b, idx) => (
                <div
                  key={b.name}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 ${
                    idx === 0
                      ? "border border-cyan-400/35 bg-gradient-to-r from-cyan-500/15 to-blue-500/10"
                      : "bg-slate-950/45"
                  }`}
                >
                  <span className="truncate font-semibold text-white">
                    {b.name}
                    {idx === 0 && (
                      <span className="ml-1 font-black text-cyan-300" aria-label="on strike">
                        *
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-slate-300">
                    <strong className="text-sm font-black text-white">{b.runs}</strong> ({b.balls})
                    <span className="ml-2 text-indigo-200/70">SR {b.strikeRate.toFixed(0)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {bowler && (
            <div className="rounded-2xl border border-purple-500/30 bg-slate-900/75 p-3.5 shadow-lg shadow-black/30 backdrop-blur">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
                Current bowler
              </h2>
              <div className="mt-2.5 rounded-xl bg-slate-950/45 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-semibold text-white">{bowler.name}</span>
                  <span className="shrink-0 tabular-nums text-xs text-slate-300">
                    <strong className="text-sm font-black text-red-300">
                      {bowler.wickets}/{bowler.runs}
                    </strong>{" "}
                    ({bowler.overs})
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-indigo-200/75">
                  <span>Economy <strong className="text-white">{bowler.economy.toFixed(2)}</strong></span>
                  <span>WD {bowler.wides} · NB {bowler.noballs}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <section aria-label="Ball by ball commentary" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-100">
            Commentary Feed
          </h2>
          <span className="text-[11px] text-indigo-200/60">
            Latest {recentFeed.length} balls
          </span>
        </div>

        {recentFeed.length === 0 ? (
          <div className="rounded-2xl border border-indigo-500/25 bg-slate-900/60 p-8 text-center text-sm text-indigo-200/70">
            Waiting for the next delivery...
          </div>
        ) : (
          <ol className="space-y-2">
            {recentFeed.map((ball, idx) => (
              <li
                key={ball.seq}
                className={`rounded-2xl border p-3.5 shadow-md shadow-black/25 backdrop-blur transition-colors ${getRowHighlight(ball)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-center gap-1">
                    <span className="text-[11px] font-bold tabular-nums text-indigo-200/80">
                      {ball.over - 1}.{ball.ballInOver}
                    </span>
                    <BallBadge ball={ball} animate={idx === 0} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-indigo-100">
                        {ball.bowler} to {ball.batsman}
                      </span>
                      {getTag(ball)}
                      {ball.commentarySource === "ai" && (
                        <span className="rounded-full border border-purple-400/50 bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-purple-200">
                          AI
                        </span>
                      )}
                      <span className="ml-auto text-[10px] tabular-nums text-indigo-200/50">
                        #{ball.seq}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-50">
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
