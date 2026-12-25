import TeamBadge, { getTeamStyle } from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-emerald-400 animate-pulse", cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300" },
    connecting: { label: "Connecting", dot: "bg-amber-400", cls: "border-amber-500/40 bg-amber-500/10 text-amber-200" },
    reconnecting: { label: "Reconnecting", dot: "bg-amber-400 animate-pulse", cls: "border-amber-500/40 bg-amber-500/15 text-amber-200" },
    offline: { label: "Offline", dot: "bg-rose-400", cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" },
    error: { label: "Error", dot: "bg-rose-400", cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider ${info.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} aria-hidden="true" />
      {info.label}
    </span>
  );
}

export default function ScoreHeader({ match, scorecard, status, user, onOpenAuth, onLogout }) {
  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const inn1 = scorecard ? scorecard.innings[1] : null;
  const teamStyle = getTeamStyle(inn?.battingTeam);

  const isChase = scorecard?.currentInnings === 2 && scorecard?.target !== null;
  const chasePct = isChase && scorecard.target > 0
    ? Math.min(100, Math.round((inn.runs / scorecard.target) * 100))
    : 0;

  return (
    <header className="bg-slate-950/95">
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-3 sm:px-5 lg:px-6">
        {/* Top brand + status + auth row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 font-black text-slate-950 text-xs shadow-lg shadow-emerald-500/20">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
                Krikbuzz <span className="text-emerald-400">Live</span>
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

        {/* Bigger broadcast scoreboard card with aria-live="polite" */}
        <div
          className="mt-3 rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-800/70 p-3.5 shadow-xl shadow-black/30 sm:px-5 sm:py-4"
          aria-live="polite"
        >
          {inn ? (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {/* Batting team badge & big score */}
                <div className="flex items-center gap-3 min-w-0">
                  <TeamBadge team={inn.battingTeam} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`truncate text-xs font-bold uppercase tracking-wider ${teamStyle.text}`}>
                        {inn.battingTeam || "Batting"}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        Inn {scorecard.currentInnings}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span className="text-3xl font-black leading-none tracking-tight tabular-nums text-white sm:text-4xl">
                        {inn.runs}/{inn.wickets}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-300 sm:text-base">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Broadcast stats strip */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-800/80 pt-2.5 sm:border-t-0 sm:pt-0 sm:justify-end">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      CRR
                    </span>
                    <span className="text-sm font-extrabold tabular-nums text-white sm:text-base">
                      {inn.runRate.toFixed(2)}
                    </span>
                  </div>

                  {isChase && (
                    <>
                      <div className="h-6 w-px bg-slate-800" aria-hidden="true" />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Target
                        </span>
                        <span className="text-sm font-extrabold tabular-nums text-amber-300 sm:text-base">
                          {scorecard.target}
                        </span>
                      </div>
                      <div className="h-6 w-px bg-slate-800" aria-hidden="true" />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Need
                        </span>
                        <span className="text-sm font-extrabold tabular-nums text-white sm:text-base">
                          {scorecard.requiredRuns}{" "}
                          <span className="text-xs font-medium text-slate-400">
                            ({scorecard.remainingBalls}b)
                          </span>
                        </span>
                      </div>
                      {scorecard.requiredRate > 0 && (
                        <>
                          <div className="h-6 w-px bg-slate-800" aria-hidden="true" />
                          <div className="flex flex-col">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              RRR
                            </span>
                            <span className="text-sm font-extrabold tabular-nums text-amber-300 sm:text-base">
                              {scorecard.requiredRate.toFixed(2)}
                            </span>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {inn.bowlingTeam && (
                    <>
                      <div className="hidden h-6 w-px bg-slate-800 sm:block" aria-hidden="true" />
                      <div className="hidden items-center gap-2 sm:flex">
                        <TeamBadge team={inn.bowlingTeam} size="sm" />
                        <div className="text-right">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {isChase && inn1 ? inn1.battingTeam : "Bowling"}
                          </div>
                          <div className="text-xs font-bold tabular-nums text-slate-200">
                            {isChase && inn1
                              ? `${inn1.runs}/${inn1.wickets} (${inn1.overs})`
                              : inn.bowlingTeam}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Chase progress bar in innings 2 */}
              {isChase && (
                <div className="mt-3 pt-2.5 border-t border-slate-800/70">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-300 mb-1.5">
                    <span>
                      Chase progress · <strong className="text-white tabular-nums">{chasePct}%</strong>
                    </span>
                    <span className="tabular-nums text-slate-400">
                      {inn.runs} / {scorecard.target} runs
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={chasePct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Chase progress toward target"
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${teamStyle.bar}`}
                      style={{ width: `${chasePct}%` }}
                    />
                  </div>
                </div>
              )}

              {scorecard.result && (
                <p className="mt-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200">
                  {scorecard.result}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-400">Waiting for live broadcast score...</p>
          )}
        </div>
      </div>
    </header>
  );
}
