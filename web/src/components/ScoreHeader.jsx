function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-emerald-400 animate-pulse", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
    connecting: { label: "Connecting", dot: "bg-amber-400", cls: "border-amber-500/40 bg-amber-500/10 text-amber-200" },
    reconnecting: { label: "Reconnecting", dot: "bg-amber-400 animate-pulse", cls: "border-amber-500/40 bg-amber-500/10 text-amber-200" },
    offline: { label: "Offline", dot: "bg-rose-400", cls: "border-rose-500/40 bg-rose-500/10 text-rose-200" },
    error: { label: "Error", dot: "bg-rose-400", cls: "border-rose-500/40 bg-rose-500/10 text-rose-200" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${info.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} aria-hidden="true" />
      {info.label}
    </span>
  );
}

export default function ScoreHeader({ match, scorecard, status, user, onOpenAuth, onLogout }) {
  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const inn1 = scorecard ? scorecard.innings[1] : null;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 font-black text-slate-950 text-sm">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                Krikbuzz Live
              </h1>
              <p className="truncate text-[11px] text-slate-400">
                {match ? match.title : "Live T20 Broadcast"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <StatusPill status={status} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-slate-300 sm:inline">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* Score readout wrapped in aria-live="polite" for assistive technology */}
        <div
          className="mt-3 rounded-xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800/80 px-3 py-2.5 sm:px-4"
          aria-live="polite"
        >
          {inn ? (
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {inn.battingTeam || "Innings"}
                </span>
                <span className="text-2xl font-black tabular-nums text-white sm:text-3xl">
                  {inn.runs}/{inn.wickets}
                </span>
                <span className="text-sm font-medium tabular-nums text-slate-300">
                  ({inn.overs} ov)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-300 tabular-nums">
                <span>
                  CRR <strong className="text-white">{inn.runRate.toFixed(2)}</strong>
                </span>
                {scorecard.currentInnings === 2 && scorecard.target !== null && (
                  <>
                    <span>
                      Target <strong className="text-amber-300">{scorecard.target}</strong>
                    </span>
                    <span>
                      Need <strong className="text-white">{scorecard.requiredRuns}</strong> off{" "}
                      <strong className="text-white">{scorecard.remainingBalls}</strong>
                    </span>
                    {scorecard.requiredRate > 0 && (
                      <span>
                        RRR <strong className="text-amber-300">{scorecard.requiredRate.toFixed(2)}</strong>
                      </span>
                    )}
                  </>
                )}
                {scorecard.currentInnings === 2 && inn1 && (
                  <span className="text-slate-400">
                    {inn1.battingTeam} {inn1.runs}/{inn1.wickets}
                  </span>
                )}
                {match && (
                  <span className="text-slate-500">Cycle {match.cycle}</span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Waiting for live score...</p>
          )}
          {scorecard?.result && (
            <p className="mt-1 text-xs font-semibold text-amber-300">{scorecard.result}</p>
          )}
        </div>
      </div>
    </header>
  );
}
