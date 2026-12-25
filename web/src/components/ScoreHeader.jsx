import TeamBadge from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-emerald-400", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
    connecting: { label: "CONNECTING", dot: "bg-neutral-400", cls: "border-neutral-700 bg-neutral-900 text-neutral-300" },
    reconnecting: { label: "RECONNECTING", dot: "bg-amber-400", cls: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
    offline: { label: "OFFLINE", dot: "bg-red-400", cls: "border-red-500/40 bg-red-500/10 text-red-300" },
    error: { label: "ERROR", dot: "bg-red-400", cls: "border-red-500/40 bg-red-500/10 text-red-300" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${info.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} aria-hidden="true" />
      {info.label}
    </span>
  );
}

export default function ScoreHeader({ match, scorecard, status, user, onOpenAuth, onLogout }) {
  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const inn1 = scorecard ? scorecard.innings[1] : null;

  const isChase = scorecard?.currentInnings === 2 && scorecard?.target !== null;
  const chasePct = isChase && scorecard.target > 0
    ? Math.min(100, Math.round((inn.runs / scorecard.target) * 100))
    : 0;

  return (
    <header className="bg-[#0a0c10]">
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-2.5 sm:px-5 lg:px-6">
        {/* Compact broadcast top bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-emerald-500/50 bg-emerald-500/15 text-[11px] font-bold tracking-tight text-emerald-400">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-white">
                Krikbuzz Live
              </h1>
              <p className="truncate text-[11px] text-neutral-400">
                {match ? match.title : "Live T20 Match Centre"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={status} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs text-neutral-300 sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded bg-emerald-500 px-3 py-1 text-xs font-semibold text-neutral-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* Neutral broadcast score strip */}
        <div
          className="mt-2.5 rounded-lg border border-neutral-800 bg-[#11141a] px-3 py-2.5 sm:px-4"
          aria-live="polite"
        >
          {inn ? (
            <>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <TeamBadge team={inn.battingTeam} active size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-medium uppercase tracking-wider text-neutral-300">
                        {inn.battingTeam || "Batting"}
                      </span>
                      <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                        Inn {scorecard.currentInnings}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span
                        key={`${inn.runs}-${inn.wickets}`}
                        className="kb-score-tick text-2xl font-bold leading-none tabular-nums text-white sm:text-3xl"
                      >
                        {inn.runs}/{inn.wickets}
                      </span>
                      <span className="text-sm font-medium tabular-nums text-neutral-400">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Aligned tabular broadcast metrics */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-800 pt-2 sm:border-t-0 sm:pt-0 sm:justify-end">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-neutral-500">CRR</div>
                    <div className="text-sm font-semibold tabular-nums text-white">
                      {inn.runRate.toFixed(2)}
                    </div>
                  </div>

                  {isChase && (
                    <>
                      <div className="h-6 w-px bg-neutral-800" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500">Target</div>
                        <div className="text-sm font-semibold tabular-nums text-white">
                          {scorecard.target}
                        </div>
                      </div>
                      <div className="h-6 w-px bg-neutral-800" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-neutral-500">Need</div>
                        <div className="text-sm font-semibold tabular-nums text-white">
                          {scorecard.requiredRuns}{" "}
                          <span className="text-xs font-normal text-neutral-400">
                            off {scorecard.remainingBalls}
                          </span>
                        </div>
                      </div>
                      {scorecard.requiredRate > 0 && (
                        <>
                          <div className="h-6 w-px bg-neutral-800" aria-hidden="true" />
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-neutral-500">RRR</div>
                            <div className="text-sm font-semibold tabular-nums text-emerald-400">
                              {scorecard.requiredRate.toFixed(2)}
                            </div>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {inn.bowlingTeam && (
                    <>
                      <div className="hidden h-6 w-px bg-neutral-800 md:block" aria-hidden="true" />
                      <div className="hidden items-center gap-2 md:flex">
                        <TeamBadge team={inn.bowlingTeam} size="sm" />
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                            {isChase && inn1 ? inn1.battingTeam : "Bowling"}
                          </div>
                          <div className="text-xs font-medium tabular-nums text-neutral-300">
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

              {isChase && (
                <div className="mt-2.5 border-t border-neutral-800 pt-2">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-neutral-400">
                    <span>Chase progress</span>
                    <span className="tabular-nums text-neutral-300">
                      {chasePct}% ({inn.runs}/{scorecard.target})
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={chasePct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Chase progress toward target"
                    className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800"
                  >
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${chasePct}%` }}
                    />
                  </div>
                </div>
              )}

              {scorecard.result && (
                <p className="mt-2 text-xs font-medium text-emerald-400">{scorecard.result}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-neutral-400">Waiting for live score...</p>
          )}
        </div>
      </div>
    </header>
  );
}
