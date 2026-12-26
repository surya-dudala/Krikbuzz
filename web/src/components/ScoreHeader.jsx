import TeamBadge from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-kb-accent", cls: "border-kb-accent/40 bg-kb-accent-surface text-kb-accent" },
    connecting: { label: "CONNECTING", dot: "bg-kb-secondary", cls: "border-kb-border bg-kb-raised text-kb-secondary" },
    reconnecting: { label: "SYNCING", dot: "bg-kb-gold", cls: "border-kb-gold/40 bg-kb-gold-surface text-kb-gold" },
    offline: { label: "OFFLINE", dot: "bg-kb-danger", cls: "border-kb-danger/40 bg-kb-danger-surface text-kb-danger" },
    error: { label: "ERROR", dot: "bg-kb-danger", cls: "border-kb-danger/40 bg-kb-danger-surface text-kb-danger" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-widest ${info.cls}`}>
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
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-kb-border bg-kb-surface text-kb-secondary transition-colors hover:border-kb-border-strong hover:bg-kb-raised hover:text-kb-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
        </svg>
      )}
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
    <header className="bg-kb-bg">
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-kb-accent/40 bg-kb-accent-surface text-[11px] font-extrabold tracking-tight text-kb-accent">
              KB
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight text-kb-text">
                  Krikbuzz <span className="font-medium text-kb-accent">Live</span>
                </h1>
              </div>
              <p className="truncate text-[11px] text-kb-secondary">
                {match ? match.title : "International T20 Match Centre"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={status} />
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-kb-secondary sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg border border-kb-border bg-kb-surface px-2.5 py-1.5 text-xs font-medium text-kb-text transition-colors hover:border-kb-border-strong hover:bg-kb-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-lg bg-kb-accent px-3.5 py-1.5 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* Hero live scoreboard */}
        <div
          className="mt-3 overflow-hidden rounded-xl border border-kb-border bg-kb-surface"
          aria-live="polite"
        >
          <div className="kb-hero-rule h-[2px] w-full" aria-hidden="true" />
          <div className="px-4 py-3 sm:px-5 sm:py-3.5">
            {inn ? (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <TeamBadge team={inn.battingTeam} active size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[11px] font-semibold uppercase tracking-widest text-kb-secondary">
                          {inn.battingTeam || "Batting"}
                        </span>
                        <span className="rounded border border-kb-border bg-kb-raised px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-kb-teal">
                          Inn {scorecard.currentInnings}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                        <span
                          key={`${inn.runs}-${inn.wickets}`}
                          className="kb-score-tick text-3xl font-extrabold leading-none tracking-tight tabular-nums text-kb-text sm:text-4xl"
                        >
                          {inn.runs}/{inn.wickets}
                        </span>
                        <span className="text-sm font-medium tabular-nums text-kb-secondary">
                          ({inn.overs} ov)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Match stats strip */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-kb-border pt-2.5 sm:border-t-0 sm:pt-0 sm:justify-end">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">CRR</div>
                      <div className="text-sm font-bold tabular-nums text-kb-text">
                        {inn.runRate.toFixed(2)}
                      </div>
                    </div>

                    {isChase && (
                      <>
                        <div className="h-7 w-px bg-kb-border" aria-hidden="true" />
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">Target</div>
                          <div className="text-sm font-bold tabular-nums text-kb-text">
                            {scorecard.target}
                          </div>
                        </div>
                        <div className="h-7 w-px bg-kb-border" aria-hidden="true" />
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">Need</div>
                          <div className="text-sm font-bold tabular-nums text-kb-gold">
                            {scorecard.requiredRuns}{" "}
                            <span className="text-xs font-medium text-kb-secondary">
                              off {scorecard.remainingBalls}
                            </span>
                          </div>
                        </div>
                        {scorecard.requiredRate > 0 && (
                          <>
                            <div className="h-7 w-px bg-kb-border" aria-hidden="true" />
                            <div>
                              <div className="text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">RRR</div>
                              <div className="text-sm font-bold tabular-nums text-kb-teal">
                                {scorecard.requiredRate.toFixed(2)}
                              </div>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {inn.bowlingTeam && (
                      <>
                        <div className="hidden h-7 w-px bg-kb-border md:block" aria-hidden="true" />
                        <div className="hidden items-center gap-2.5 md:flex">
                          <TeamBadge team={inn.bowlingTeam} size="sm" />
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-widest text-kb-secondary">
                              {isChase && inn1 ? inn1.battingTeam : "Bowling"}
                            </div>
                            <div className="text-xs font-semibold tabular-nums text-kb-text">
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
                  <div className="mt-3 border-t border-kb-border pt-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-kb-secondary">
                      <span>Chase progress</span>
                      <span className="tabular-nums font-semibold text-kb-text">
                        {chasePct}% · {inn.runs}/{scorecard.target}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={chasePct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Chase progress toward target"
                      className="h-1.5 w-full overflow-hidden rounded-full bg-kb-raised"
                    >
                      <div
                        className="kb-progress-fill h-full rounded-full transition-all duration-300"
                        style={{ width: `${chasePct}%` }}
                      />
                    </div>
                  </div>
                )}

                {scorecard.result && (
                  <p className="mt-2.5 text-xs font-semibold text-kb-gold">{scorecard.result}</p>
                )}
              </>
            ) : (
              <div className="flex items-center gap-3 py-1">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-kb-raised" />
                <div className="space-y-2">
                  <div className="h-3 w-28 animate-pulse rounded bg-kb-raised" />
                  <div className="h-6 w-40 animate-pulse rounded bg-kb-raised" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
