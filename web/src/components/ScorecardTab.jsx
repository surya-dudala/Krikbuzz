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
        <div className="h-12 animate-pulse rounded-lg bg-neutral-900" />
        <div className="h-48 animate-pulse rounded-lg bg-neutral-900" />
      </div>
    );
  }

  if (error && !scorecard) {
    return (
      <div className="rounded-lg border border-red-500/40 bg-red-950/20 p-5 text-center">
        <p className="text-sm text-red-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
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
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active
                  ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                  : "border-neutral-800 bg-[#11141a] text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
              }`}
            >
              <TeamBadge team={data?.battingTeam || `Innings ${num}`} active={active} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">
                  {data?.battingTeam || `Innings ${num}`}
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums text-neutral-400">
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
        <div className="rounded-lg border border-neutral-800 bg-[#11141a] p-6 text-center text-sm text-neutral-400">
          Innings {selectedInn} has not started yet.
        </div>
      ) : (
        <>
          {/* Batting card with expandable rows */}
          <section className="overflow-hidden rounded-lg border border-neutral-800 bg-[#11141a]">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-800 px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="truncate text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  {inn.battingTeam} Batting
                </h2>
              </div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-white">
                {inn.runs}/{inn.wickets} ({inn.overs})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 bg-[#0d1016] text-[10px] uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Batter</th>
                    <th className="px-2 py-2 text-right font-medium">R</th>
                    <th className="px-2 py-2 text-right font-medium">B</th>
                    <th className="px-3.5 py-2 text-right font-medium">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {inn.batters.map((b) => {
                    const isOpen = expandedBatter === b.name;
                    const atCrease =
                      !b.isOut &&
                      (b.name === inn.currentStriker || b.name === inn.currentNonStriker);
                    return (
                      <Fragment key={b.name}>
                        <tr className={atCrease ? "bg-emerald-500/5" : ""}>
                          <td className="px-3.5 py-2.5">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => setExpandedBatter(isOpen ? null : b.name)}
                              className="flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500 transition-transform ${
                                  isOpen ? "rotate-90 text-emerald-400" : ""
                                }`}
                                aria-hidden="true"
                              >
                                <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <span className="min-w-0">
                                <span className="block font-medium text-white">
                                  {b.name}
                                  {b.name === inn.currentStriker && !b.isOut && (
                                    <span className="ml-1 text-emerald-400">*</span>
                                  )}
                                </span>
                                <span className="block text-[11px] text-neutral-500">
                                  {b.dismissal}
                                </span>
                              </span>
                            </button>
                          </td>
                          <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-white">
                            {b.runs}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-neutral-400">
                            {b.balls}
                          </td>
                          <td className="px-3.5 py-2.5 text-right tabular-nums text-neutral-300">
                            {b.strikeRate.toFixed(1)}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-[#0a0c10]">
                            <td colSpan={4} className="px-9 py-2.5">
                              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] tabular-nums text-neutral-300">
                                <span>
                                  Fours <strong className="ml-1 text-emerald-400">{b.fours}</strong>
                                </span>
                                <span>
                                  Sixes <strong className="ml-1 text-emerald-400">{b.sixes}</strong>
                                </span>
                                <span>
                                  Strike rate{" "}
                                  <strong className="ml-1 text-white">{b.strikeRate.toFixed(1)}</strong>
                                </span>
                                <span>
                                  Boundary runs{" "}
                                  <strong className="ml-1 text-white">{b.fours * 4 + b.sixes * 6}</strong>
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 bg-[#0d1016] px-3.5 py-2 text-xs text-neutral-400">
              <span>
                Extras <strong className="tabular-nums text-amber-300">{inn.extras.total}</strong>{" "}
                <span className="tabular-nums text-neutral-500">
                  (wd {inn.extras.wide}, nb {inn.extras.noball}, b {inn.extras.bye}, lb {inn.extras.legbye})
                </span>
              </span>
              <span className="tabular-nums">
                RR <strong className="text-white">{inn.runRate.toFixed(2)}</strong>
              </span>
            </div>
          </section>

          {/* Bowling card */}
          <section className="overflow-hidden rounded-lg border border-neutral-800 bg-[#11141a]">
            <div className="border-b border-neutral-800 px-3.5 py-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                {inn.bowlingTeam} Bowling
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 bg-[#0d1016] text-[10px] uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Bowler</th>
                    <th className="px-2 py-2 text-right font-medium">O</th>
                    <th className="px-2 py-2 text-right font-medium">R</th>
                    <th className="px-2 py-2 text-right font-medium">W</th>
                    <th className="px-3.5 py-2 text-right font-medium">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name}>
                      <td className="px-3.5 py-2.5 font-medium text-white">{bw.name}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-neutral-400">{bw.overs}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-neutral-300">{bw.runs}</td>
                      <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-red-400">
                        {bw.wickets}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-neutral-300">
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
            <section className="rounded-lg border border-neutral-800 bg-[#11141a] p-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                Fall of Wickets
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {inn.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicket}
                    className="rounded border border-neutral-800 bg-[#0a0c10] px-2.5 py-1 text-[11px] tabular-nums text-neutral-300"
                  >
                    <strong className="text-red-400">
                      {fow.runs}-{fow.wicket}
                    </strong>{" "}
                    {fow.batter} <span className="text-neutral-500">({fow.overs})</span>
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
