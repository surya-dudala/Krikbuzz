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
        <div className="h-16 animate-pulse rounded-xl border border-kb-border bg-kb-surface" />
        <div className="h-56 animate-pulse rounded-xl border border-kb-border bg-kb-surface" />
      </div>
    );
  }

  if (error && !scorecard) {
    return (
      <div className="rounded-xl border border-kb-danger/40 bg-kb-danger-surface p-6 text-center">
        <p className="text-sm font-medium text-kb-danger">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-kb-accent px-4 py-1.5 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
        >
          Retry
        </button>
      </div>
    );
  }

  const inn = scorecard?.innings?.[selectedInn];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5" role="tablist" aria-label="Innings selector">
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
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent ${
                active
                  ? "border-kb-accent/60 bg-kb-raised text-kb-text"
                  : "border-kb-border bg-kb-surface text-kb-secondary hover:border-kb-border-strong hover:text-kb-text"
              }`}
            >
              <TeamBadge team={data?.battingTeam || `Innings ${num}`} active={active} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-kb-text">
                  {data?.battingTeam || `Innings ${num}`}
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums text-kb-secondary">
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
        <div className="rounded-xl border border-kb-border bg-kb-surface p-8 text-center text-sm text-kb-secondary">
          Innings {selectedInn} has not started yet.
        </div>
      ) : (
        <>
          {/* Batting card with expandable rows */}
          <section className="overflow-hidden rounded-xl border border-kb-border bg-kb-surface">
            <div className="flex items-center justify-between gap-2 border-b border-kb-border px-4 py-3">
              <h2 className="truncate text-[11px] font-bold uppercase tracking-widest text-kb-text">
                {inn.battingTeam} Batting
              </h2>
              <span className="shrink-0 text-xs font-bold tabular-nums text-kb-text">
                {inn.runs}/{inn.wickets} <span className="font-medium text-kb-secondary">({inn.overs})</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-kb-border bg-kb-bg/60 text-[10px] uppercase tracking-widest text-kb-secondary">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Batter</th>
                    <th className="px-2 py-2.5 text-right font-semibold">R</th>
                    <th className="px-2 py-2.5 text-right font-semibold">B</th>
                    <th className="px-4 py-2.5 text-right font-semibold">SR</th>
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
                        <tr className={atCrease ? "bg-kb-accent-surface/50" : "hover:bg-kb-raised/30 transition-colors"}>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setExpandedBatter(isOpen ? null : b.name)}
                              className="flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-kb-accent"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform ${
                                  isOpen
                                    ? "rotate-90 text-kb-accent"
                                    : "text-kb-secondary"
                                }`}
                                aria-hidden="true"
                              >
                                <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <span className="min-w-0">
                                <span className="block font-semibold text-kb-text">
                                  {b.name}
                                  {b.name === inn.currentStriker && !b.isOut && (
                                    <span className="ml-1 text-kb-accent">*</span>
                                  )}
                                </span>
                                <span className="block text-[11px] text-kb-secondary">
                                  {b.dismissal}
                                </span>
                              </span>
                            </button>
                          </td>
                          <td className="px-2 py-2.5 text-right font-bold tabular-nums text-kb-text">
                            {b.runs}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">
                            {b.balls}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-kb-secondary">
                            {b.strikeRate.toFixed(1)}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-kb-bg/70">
                            <td colSpan={4} className="px-10 py-2.5">
                              <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] tabular-nums text-kb-secondary">
                                <span>
                                  Fours <strong className="ml-1 text-kb-teal">{b.fours}</strong>
                                </span>
                                <span>
                                  Sixes <strong className="ml-1 text-kb-gold">{b.sixes}</strong>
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-kb-border bg-kb-bg/50 px-4 py-2.5 text-xs text-kb-secondary">
              <span>
                Extras <strong className="tabular-nums text-kb-gold">{inn.extras.total}</strong>{" "}
                <span className="tabular-nums text-kb-secondary">
                  (wd {inn.extras.wide}, nb {inn.extras.noball}, b {inn.extras.bye}, lb {inn.extras.legbye})
                </span>
              </span>
              <span className="tabular-nums">
                Run rate <strong className="text-kb-text">{inn.runRate.toFixed(2)}</strong>
              </span>
            </div>
          </section>

          {/* Bowling card */}
          <section className="overflow-hidden rounded-xl border border-kb-border bg-kb-surface">
            <div className="border-b border-kb-border px-4 py-3">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
                {inn.bowlingTeam} Bowling
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-kb-border bg-kb-bg/60 text-[10px] uppercase tracking-widest text-kb-secondary">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Bowler</th>
                    <th className="px-2 py-2.5 text-right font-semibold">O</th>
                    <th className="px-2 py-2.5 text-right font-semibold">R</th>
                    <th className="px-2 py-2.5 text-right font-semibold">W</th>
                    <th className="px-4 py-2.5 text-right font-semibold">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kb-border">
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name} className="hover:bg-kb-raised/30 transition-colors">
                      <td className="px-4 py-2.5 font-semibold text-kb-text">{bw.name}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">{bw.overs}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">{bw.runs}</td>
                      <td className="px-2 py-2.5 text-right font-bold tabular-nums text-kb-danger">
                        {bw.wickets}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-kb-secondary">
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
            <section className="rounded-xl border border-kb-border bg-kb-surface p-4">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
                Fall of Wickets
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {inn.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicket}
                    className="rounded-lg border border-kb-border bg-kb-raised/60 px-2.5 py-1 text-[11px] tabular-nums text-kb-secondary"
                  >
                    <strong className="text-kb-danger">
                      {fow.runs}-{fow.wicket}
                    </strong>{" "}
                    {fow.batter} <span>({fow.overs})</span>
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
