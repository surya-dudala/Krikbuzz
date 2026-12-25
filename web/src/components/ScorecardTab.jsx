import { useEffect, useState } from "react";
import TeamBadge from "./TeamBadge.jsx";

export default function ScorecardTab({ scorecard, loading, error, onRetry }) {
  const [selectedInn, setSelectedInn] = useState(1);

  useEffect(() => {
    if (scorecard?.currentInnings) {
      setSelectedInn(scorecard.currentInnings);
    }
  }, [scorecard?.currentInnings]);

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-14 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-52 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  if (error && !scorecard) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
        <p className="text-sm font-semibold text-rose-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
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
              onClick={() => setSelectedInn(num)}
              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? "border-emerald-400/70 bg-emerald-500/10 text-white shadow-md shadow-black/20"
                  : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <TeamBadge team={data?.battingTeam || `Innings ${num}`} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">
                  {data?.battingTeam || `Innings ${num}`}
                </div>
                <div className="mt-0.5 tabular-nums text-[11px] opacity-90">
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
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          Innings {selectedInn} has not started yet.
        </div>
      ) : (
        <>
          {/* Batting card */}
          <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-black/25">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <TeamBadge team={inn.battingTeam} size="sm" />
                <h2 className="truncate text-xs font-bold uppercase tracking-wider text-slate-200">
                  {inn.battingTeam} Batting
                </h2>
              </div>
              <span className="shrink-0 text-xs font-extrabold tabular-nums text-white">
                {inn.runs}/{inn.wickets} ({inn.overs})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Batter</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">B</th>
                    <th className="px-2 py-2 text-right font-semibold">4s</th>
                    <th className="px-2 py-2 text-right font-semibold">6s</th>
                    <th className="px-3.5 py-2 text-right font-semibold">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {inn.batters.map((b) => {
                    const atCrease = !b.isOut && (b.name === inn.currentStriker || b.name === inn.currentNonStriker);
                    return (
                      <tr key={b.name} className={atCrease ? "bg-emerald-500/5" : ""}>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-white">
                            {b.name}
                            {b.name === inn.currentStriker && !b.isOut && (
                              <span className="ml-1 text-emerald-400">*</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{b.dismissal}</div>
                        </td>
                        <td className="px-2 py-2.5 text-right font-extrabold tabular-nums text-white">{b.runs}</td>
                        <td className="px-2 py-2.5 text-right tabular-nums text-slate-300">{b.balls}</td>
                        <td className="px-2 py-2.5 text-right tabular-nums text-sky-300">{b.fours}</td>
                        <td className="px-2 py-2.5 text-right tabular-nums text-amber-300">{b.sixes}</td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums text-slate-300">
                          {b.strikeRate.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/50 px-3.5 py-2 text-xs text-slate-300">
              <span>
                Extras <strong className="text-white tabular-nums">{inn.extras.total}</strong>{" "}
                <span className="text-slate-400 tabular-nums">
                  (wd {inn.extras.wide}, nb {inn.extras.noball}, b {inn.extras.bye}, lb {inn.extras.legbye})
                </span>
              </span>
              <span className="tabular-nums">
                RR <strong className="text-emerald-300">{inn.runRate.toFixed(2)}</strong>
              </span>
            </div>
          </section>

          {/* Bowling card */}
          <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-black/25">
            <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
              <TeamBadge team={inn.bowlingTeam} size="sm" />
              <h2 className="truncate text-xs font-bold uppercase tracking-wider text-slate-200">
                {inn.bowlingTeam} Bowling
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Bowler</th>
                    <th className="px-2 py-2 text-right font-semibold">O</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">W</th>
                    <th className="px-3.5 py-2 text-right font-semibold">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name}>
                      <td className="px-3.5 py-2.5 font-semibold text-white">{bw.name}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-300">{bw.overs}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-300">{bw.runs}</td>
                      <td className="px-2 py-2.5 text-right font-extrabold tabular-nums text-rose-300">
                        {bw.wickets}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-slate-300">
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
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/85 p-3.5 shadow-lg shadow-black/25">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Fall of Wickets
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {inn.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicket}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] tabular-nums text-slate-300"
                  >
                    <strong className="text-rose-300">
                      {fow.runs}-{fow.wicket}
                    </strong>{" "}
                    {fow.batter} <span className="text-slate-500">({fow.overs})</span>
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
