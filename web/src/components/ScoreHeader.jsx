import TeamBadge from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-white", cls: "border-emerald-500 bg-emerald-700 text-white" },
    connecting: { label: "CONNECTING", dot: "bg-neutral-200", cls: "border-neutral-600 bg-neutral-800 text-white" },
    reconnecting: { label: "RECONNECTING", dot: "bg-neutral-950", cls: "border-amber-400 bg-amber-500 text-neutral-950" },
    offline: { label: "OFFLINE", dot: "bg-white", cls: "border-red-500 bg-red-600 text-white" },
    error: { label: "ERROR", dot: "bg-white", cls: "border-red-500 bg-red-600 text-white" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${info.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} aria-hidden="true" />
      {info.label}
    </span>
  );
}

function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-7 items-center gap-1 rounded border border-neutral-600 bg-neutral-900 px-2 text-[11px] font-semibold text-white hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
        </svg>
      )}
      <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}

export default function ScoreHeader({
  match,
  scorecard,
  status,
  user,
  theme,
  onToggleTheme,
  onOpenAuth,
  onLogout
}) {
  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const inn1 = scorecard ? scorecard.innings[1] : null;

  const isChase = scorecard?.currentInnings === 2 && scorecard?.target !== null;
  const chasePct = isChase && scorecard.target > 0
    ? Math.min(100, Math.round((inn.runs / scorecard.target) * 100))
    : 0;

  return (
    <header className="bg-[#050506]">
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-2.5 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-emerald-500 bg-emerald-700 text-[11px] font-bold tracking-tight text-white">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white">
                Krikbuzz Live
              </h1>
              <p className="truncate text-[11px] text-neutral-300">
                {match ? match.title : "Live T20 Match Centre"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={status} />
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-neutral-200 sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded border border-neutral-600 bg-neutral-900 px-2.5 py-1 text-xs font-semibold text-white hover:border-neutral-400 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded border border-emerald-500 bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* High-contrast score strip */}
        <div
          className="mt-2.5 rounded-lg border border-neutral-700 bg-[#0e1014] px-3 py-2.5 sm:px-4"
          aria-live="polite"
        >
          {inn ? (
            <>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <TeamBadge team={inn.battingTeam} active size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold uppercase tracking-wider text-neutral-200">
                        {inn.battingTeam || "Batting"}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-300">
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
                      <span className="text-sm font-medium tabular-nums text-neutral-300">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-700 pt-2 sm:border-t-0 sm:pt-0 sm:justify-end">
                  <div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-300">CRR</div>
                    <div className="text-sm font-bold tabular-nums text-white">
                      {inn.runRate.toFixed(2)}
                    </div>
                  </div>

                  {isChase && (
                    <>
                      <div className="h-6 w-px bg-neutral-700" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-300">Target</div>
                        <div className="text-sm font-bold tabular-nums text-white">
                          {scorecard.target}
                        </div>
                      </div>
                      <div className="h-6 w-px bg-neutral-700" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-300">Need</div>
                        <div className="text-sm font-bold tabular-nums text-white">
                          {scorecard.requiredRuns}{" "}
                          <span className="text-xs font-medium text-neutral-300">
                            off {scorecard.remainingBalls}
                          </span>
                        </div>
                      </div>
                      {scorecard.requiredRate > 0 && (
                        <>
                          <div className="h-6 w-px bg-neutral-700" aria-hidden="true" />
                          <div>
                            <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-300">RRR</div>
                            <div className="text-sm font-bold tabular-nums text-emerald-400">
                              {scorecard.requiredRate.toFixed(2)}
                            </div>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {inn.bowlingTeam && (
                    <>
                      <div className="hidden h-6 w-px bg-neutral-700 md:block" aria-hidden="true" />
                      <div className="hidden items-center gap-2 md:flex">
                        <TeamBadge team={inn.bowlingTeam} size="sm" />
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-300">
                            {isChase && inn1 ? inn1.battingTeam : "Bowling"}
                          </div>
                          <div className="text-xs font-semibold tabular-nums text-white">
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
                <div className="mt-2.5 border-t border-neutral-700 pt-2">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-neutral-200">
                    <span>Chase progress</span>
                    <span className="tabular-nums text-white">
                      {chasePct}% ({inn.runs}/{scorecard.target})
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={chasePct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Chase progress toward target"
                    className="h-2 w-full overflow-hidden rounded-full border border-neutral-700 bg-neutral-900"
                  >
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${chasePct}%` }}
                    />
                  </div>
                </div>
              )}

              {scorecard.result && (
                <p className="mt-2 text-xs font-semibold text-emerald-400">{scorecard.result}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-neutral-200">Waiting for live score...</p>
          )}
        </div>
      </div>
    </header>
  );
}
