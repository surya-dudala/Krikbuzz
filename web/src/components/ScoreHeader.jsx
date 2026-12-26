import TeamBadge from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-kb-on-accent", cls: "border-kb-accent-border bg-kb-accent text-kb-on-accent" },
    connecting: { label: "CONNECTING", dot: "bg-kb-secondary", cls: "border-kb-border-strong bg-kb-raised text-kb-text" },
    reconnecting: { label: "RECONNECTING", dot: "bg-kb-on-warning", cls: "border-kb-warning-border bg-kb-warning text-kb-on-warning" },
    offline: { label: "OFFLINE", dot: "bg-kb-on-danger", cls: "border-kb-danger-border bg-kb-danger text-kb-on-danger" },
    error: { label: "ERROR", dot: "bg-kb-on-danger", cls: "border-kb-danger-border bg-kb-danger text-kb-on-danger" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${info.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} aria-hidden="true" />
      {info.label}
    </span>
  );
}

export default function ScoreHeader({
  match,
  scorecard,
  status,
  user,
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
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-2.5 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-kb-accent-border bg-kb-accent text-[11px] font-bold tracking-tight text-kb-on-accent">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-kb-text">
                Krikbuzz Live
              </h1>
              <p className="truncate text-[11px] text-kb-secondary">
                {match ? match.title : "Live T20 Match Centre"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={status} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-kb-secondary sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded border border-kb-border-strong bg-kb-raised px-2.5 py-1 text-xs font-semibold text-kb-text hover:border-kb-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded border border-kb-accent-border bg-kb-accent px-3 py-1 text-xs font-semibold text-kb-on-accent hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* High-contrast score strip */}
        <div
          className="mt-2.5 rounded-lg border border-kb-border bg-kb-surface px-3 py-2.5 sm:px-4"
          aria-live="polite"
        >
          {inn ? (
            <>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <TeamBadge team={inn.battingTeam} active size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold uppercase tracking-wider text-kb-secondary">
                        {inn.battingTeam || "Batting"}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-kb-muted">
                        Inn {scorecard.currentInnings}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span
                        key={`${inn.runs}-${inn.wickets}`}
                        className="kb-score-tick text-2xl font-bold leading-none tabular-nums text-kb-text sm:text-3xl"
                      >
                        {inn.runs}/{inn.wickets}
                      </span>
                      <span className="text-sm font-medium tabular-nums text-kb-secondary">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-kb-border pt-2 sm:border-t-0 sm:pt-0 sm:justify-end">
                  <div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-kb-muted">CRR</div>
                    <div className="text-sm font-bold tabular-nums text-kb-text">
                      {inn.runRate.toFixed(2)}
                    </div>
                  </div>

                  {isChase && (
                    <>
                      <div className="h-6 w-px bg-kb-border" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-kb-muted">Target</div>
                        <div className="text-sm font-bold tabular-nums text-kb-text">
                          {scorecard.target}
                        </div>
                      </div>
                      <div className="h-6 w-px bg-kb-border" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-kb-muted">Need</div>
                        <div className="text-sm font-bold tabular-nums text-kb-text">
                          {scorecard.requiredRuns}{" "}
                          <span className="text-xs font-medium text-kb-secondary">
                            off {scorecard.remainingBalls}
                          </span>
                        </div>
                      </div>
                      {scorecard.requiredRate > 0 && (
                        <>
                          <div className="h-6 w-px bg-kb-border" aria-hidden="true" />
                          <div>
                            <div className="text-[10px] font-medium uppercase tracking-wider text-kb-muted">RRR</div>
                            <div className="text-sm font-bold tabular-nums text-kb-accent-text">
                              {scorecard.requiredRate.toFixed(2)}
                            </div>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {inn.bowlingTeam && (
                    <>
                      <div className="hidden h-6 w-px bg-kb-border md:block" aria-hidden="true" />
                      <div className="hidden items-center gap-2 md:flex">
                        <TeamBadge team={inn.bowlingTeam} size="sm" />
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-kb-muted">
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
                <div className="mt-2.5 border-t border-kb-border pt-2">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-kb-secondary">
                    <span>Chase progress</span>
                    <span className="tabular-nums text-kb-text">
                      {chasePct}% ({inn.runs}/{scorecard.target})
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={chasePct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Chase progress toward target"
                    className="h-2 w-full overflow-hidden rounded-full border border-kb-border bg-kb-input"
                  >
                    <div
                      className="h-full rounded-full bg-kb-accent transition-all duration-300"
                      style={{ width: `${chasePct}%` }}
                    />
                  </div>
                </div>
              )}

              {scorecard.result && (
                <p className="mt-2 text-xs font-semibold text-kb-accent-text">{scorecard.result}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-kb-secondary">Waiting for live score...</p>
          )}
        </div>
      </div>
    </header>
  );
}
