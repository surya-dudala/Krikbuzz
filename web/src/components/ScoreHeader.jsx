import TeamBadge, { getTeamStyle } from "./TeamBadge.jsx";

function StatusPill({ status }) {
  const map = {
    live: { label: "LIVE", dot: "bg-emerald-300 animate-pulse", cls: "border-emerald-300/50 bg-emerald-500/20 text-emerald-100" },
    connecting: { label: "Connecting", dot: "bg-amber-300", cls: "border-amber-300/50 bg-amber-500/20 text-amber-100" },
    reconnecting: { label: "Reconnecting", dot: "bg-amber-300 animate-pulse", cls: "border-amber-300/50 bg-amber-500/20 text-amber-100" },
    offline: { label: "Offline", dot: "bg-rose-300", cls: "border-rose-300/50 bg-rose-500/20 text-rose-100" },
    error: { label: "Error", dot: "bg-rose-300", cls: "border-rose-300/50 bg-rose-500/20 text-rose-100" }
  };
  const info = map[status] || map.connecting;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider ${info.cls}`}>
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
    <header>
      <div className="mx-auto max-w-7xl px-3 pt-3 pb-3 sm:px-5 lg:px-6">
        {/* Top brand + status + auth row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 text-xs font-black text-white shadow-lg shadow-blue-600/30">
              KB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                Krikbuzz{" "}
                <span className="bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">
                  Live
                </span>
              </h1>
              <p className="truncate text-[11px] text-indigo-200/80">
                {match ? match.title : "Live T20 Broadcast"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusPill status={status} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-semibold text-indigo-100 sm:inline">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg border border-indigo-400/40 bg-slate-900/80 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-lg bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/30 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* Bright team-coloured gradient score header */}
        <div
          className={`mt-3 rounded-2xl border border-white/20 bg-gradient-to-r p-3.5 shadow-xl shadow-black/40 sm:px-5 sm:py-4 ${teamStyle.headerBg}`}
          aria-live="polite"
        >
          {inn ? (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <TeamBadge team={inn.battingTeam} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-extrabold uppercase tracking-wider text-white">
                        {inn.battingTeam || "Batting"}
                      </span>
                      <span className="rounded-full bg-slate-950/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/95">
                        Inn {scorecard.currentInnings}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span className="text-3xl font-black leading-none tracking-tight tabular-nums text-white drop-shadow-sm sm:text-4xl">
                        {inn.runs}/{inn.wickets}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-white/90 sm:text-base">
                        ({inn.overs} ov)
                      </span>
                    </div>
                  </div>
                </div>

                {/* High-contrast translucent broadcast stat chips */}
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <div className="rounded-xl bg-slate-950/35 px-3 py-1.5 backdrop-blur-sm">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                      CRR
                    </div>
                    <div className="text-sm font-black tabular-nums text-white sm:text-base">
                      {inn.runRate.toFixed(2)}
                    </div>
                  </div>

                  {isChase && (
                    <>
                      <div className="rounded-xl bg-slate-950/35 px-3 py-1.5 backdrop-blur-sm">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                          Target
                        </div>
                        <div className="text-sm font-black tabular-nums text-yellow-200 sm:text-base">
                          {scorecard.target}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/35 px-3 py-1.5 backdrop-blur-sm">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                          Need
                        </div>
                        <div className="text-sm font-black tabular-nums text-white sm:text-base">
                          {scorecard.requiredRuns}{" "}
                          <span className="text-xs font-semibold text-white/85">
                            ({scorecard.remainingBalls}b)
                          </span>
                        </div>
                      </div>
                      {scorecard.requiredRate > 0 && (
                        <div className="rounded-xl bg-slate-950/35 px-3 py-1.5 backdrop-blur-sm">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                            RRR
                          </div>
                          <div className="text-sm font-black tabular-nums text-yellow-200 sm:text-base">
                            {scorecard.requiredRate.toFixed(2)}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {inn.bowlingTeam && (
                    <div className="hidden items-center gap-2 rounded-xl bg-slate-950/35 px-3 py-1.5 backdrop-blur-sm sm:flex">
                      <TeamBadge team={inn.bowlingTeam} size="sm" />
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                          {isChase && inn1 ? inn1.battingTeam : "Bowling"}
                        </div>
                        <div className="text-xs font-extrabold tabular-nums text-white">
                          {isChase && inn1
                            ? `${inn1.runs}/${inn1.wickets} (${inn1.overs})`
                            : inn.bowlingTeam}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Chase progress bar */}
              {isChase && (
                <div className="mt-3 border-t border-white/20 pt-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-white">
                    <span>
                      Chase Progress · <span className="tabular-nums">{chasePct}%</span>
                    </span>
                    <span className="tabular-nums text-white/90">
                      {inn.runs} / {scorecard.target} runs
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={chasePct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Chase progress toward target"
                    className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950/45"
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${teamStyle.bar}`}
                      style={{ width: `${chasePct}%` }}
                    />
                  </div>
                </div>
              )}

              {scorecard.result && (
                <p className="mt-2.5 rounded-xl bg-slate-950/45 px-3 py-1.5 text-xs font-extrabold text-yellow-200">
                  {scorecard.result}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm font-semibold text-white">Waiting for live broadcast score...</p>
          )}
        </div>
      </div>
    </header>
  );
}
