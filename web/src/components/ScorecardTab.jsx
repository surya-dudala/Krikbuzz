import { Fragment, useEffect, useState } from "react";
import TeamBadge from "./TeamBadge.jsx";

export default function ScorecardTab({ scorecard, loading, error, onRetry }) {
  const [selectedInn, setSelectedInn] = useState(1);
  const [expandedBatter, setExpandedBatter] = useState(null);

  useEffect(() => {
    if (scorecard?.currentInnings) {
      setSelectedInn(scorecard.currentInnings);
    }
  }, [scorecard?.currentInnings]);

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-12 animate-pulse rounded-lg bg-kb-raised" />
        <div className="h-48 animate-pulse rounded-lg bg-kb-raised" />
      </div>
    );
  }

  if (error && !scorecard) {
    return (
      <div className="rounded-lg border border-kb-danger-border bg-kb-danger-surface p-5 text-center">
        <p className="text-sm text-kb-danger-text">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded border border-kb-accent-border bg-kb-accent px-4 py-1.5 text-xs font-semibold text-kb-on-accent hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
        >
          Retry
        </button>
      </div>
    );
  }

  const inn = scorecard?.innings?.[selectedInn];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Innings selector">
        {[1, 2].map((num) => {
          const data = scorecard?.innings?.[num];
          const active = selectedInn === num;
          return (
            <button
              key={num}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSelectedInn(num);
                setExpandedBatter(null);
              }}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border ${
                active
                  ? "border-kb-accent-border bg-kb-raised text-kb-text"
                  : "border-kb-border bg-kb-surface text-kb-secondary hover:border-kb-border-strong hover:text-kb-text"
              }`}
            >
              <TeamBadge team={data?.battingTeam || `Innings ${num}`} active={active} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">
                  {data?.battingTeam || `Innings ${num}`}
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums text-kb-muted">
                  {data && (data.legalBalls > 0 || data.runs > 0)
                    ? `${data.runs}/${data.wickets} (${data.overs})`
                    : "Yet to bat"}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {!inn || (inn.batters.length === 0 && inn.bowlers.length === 0) ? (
        <div className="rounded-lg border border-kb-border bg-kb-surface p-6 text-center text-sm text-kb-secondary">
          Innings {selectedInn} has not started yet.
        </div>
      ) : (
        <>
          {/* Batting card with expandable rows */}
          <section className="overflow-hidden rounded-lg border border-kb-border bg-kb-surface">
            <div className="flex items-center justify-between gap-2 border-b border-kb-border px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="truncate text-xs font-bold uppercase tracking-wider text-kb-text">
                  {inn.battingTeam} Batting
                </h2>
              </div>
              <span className="shrink-0 text-xs font-bold tabular-nums text-kb-text">
                {inn.runs}/{inn.wickets} ({inn.overs})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-kb-border bg-kb-input text-[10px] uppercase tracking-wider text-kb-muted">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Batter</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">B</th>
                    <th className="px-3.5 py-2 text-right font-semibold">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kb-border">
                  {inn.batters.map((b) => {
                    const isOpen = expandedBatter === b.name;
                    const atCrease =
                      !b.isOut &&
                      (b.name === inn.currentStriker || b.name === inn.currentNonStriker);
                    return (
                      <Fragment key={b.name}>
                        <tr className={atCrease ? "bg-kb-accent-surface" : ""}>
                          <td className="px-3.5 py-2.5">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setExpandedBatter(isOpen ? null : b.name)}
                              className="flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-kb-accent-border"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform ${
                                  isOpen
                                    ? "rotate-90 text-kb-accent-text"
                                    : "text-kb-muted"
                                }`}
                                aria-hidden="true"
                              >
                                <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <span className="min-w-0">
                                <span className="block font-semibold text-kb-text">
                                  {b.name}
                                  {b.name === inn.currentStriker && !b.isOut && (
                                    <span className="ml-1 text-kb-accent-text">*</span>
                                  )}
                                </span>
                                <span className="block text-[11px] text-kb-secondary">
                                  {b.dismissal}
                                </span>
                              </span>
                            </button>
                          </td>
                          <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-kb-text">
                            {b.runs}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">
                            {b.balls}
                          </td>
                          <td className="px-3.5 py-2.5 text-right tabular-nums text-kb-secondary">
                            {b.strikeRate.toFixed(1)}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-kb-input">
                            <td colSpan={4} className="px-9 py-2.5">
                              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] tabular-nums text-kb-secondary">
                                <span>
                                  Fours <strong className="ml-1 text-kb-accent-text">{b.fours}</strong>
                                </span>
                                <span>
                                  Sixes <strong className="ml-1 text-kb-accent-text">{b.sixes}</strong>
                                </span>
                                <span>
                                  Strike rate{" "}
                                  <strong className="ml-1 text-kb-text">{b.strikeRate.toFixed(1)}</strong>
                                </span>
                                <span>
                                  Boundary runs{" "}
                                  <strong className="ml-1 text-kb-text">{b.fours * 4 + b.sixes * 6}</strong>
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-kb-border bg-kb-input px-3.5 py-2 text-xs text-kb-secondary">
              <span>
                Extras <strong className="tabular-nums text-kb-warning-text">{inn.extras.total}</strong>{" "}
                <span className="tabular-nums text-kb-muted">
                  (wd {inn.extras.wide}, nb {inn.extras.noball}, b {inn.extras.bye}, lb {inn.extras.legbye})
                </span>
              </span>
              <span className="tabular-nums">
                RR <strong className="text-kb-text">{inn.runRate.toFixed(2)}</strong>
              </span>
            </div>
          </section>

          {/* Bowling card */}
          <section className="overflow-hidden rounded-lg border border-kb-border bg-kb-surface">
            <div className="border-b border-kb-border px-3.5 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-kb-text">
                {inn.bowlingTeam} Bowling
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-kb-border bg-kb-input text-[10px] uppercase tracking-wider text-kb-muted">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Bowler</th>
                    <th className="px-2 py-2 text-right font-semibold">O</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">W</th>
                    <th className="px-3.5 py-2 text-right font-semibold">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kb-border">
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name}>
                      <td className="px-3.5 py-2.5 font-semibold text-kb-text">{bw.name}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">{bw.overs}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">{bw.runs}</td>
                      <td className="px-2 py-2.5 text-right font-bold tabular-nums text-kb-danger-text">
                        {bw.wickets}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-kb-secondary">
                        {bw.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Fall of wickets */}
          {inn.fallOfWickets.length > 0 && (
            <section className="rounded-lg border border-kb-border bg-kb-surface p-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-kb-text">
                Fall of Wickets
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {inn.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicket}
                    className="rounded border border-kb-border bg-kb-input px-2.5 py-1 text-[11px] tabular-nums text-kb-secondary"
                  >
                    <strong className="text-kb-danger-text">
                      {fow.runs}-{fow.wicket}
                    </strong>{" "}
                    {fow.batter} <span className="text-kb-muted">({fow.overs})</span>
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
