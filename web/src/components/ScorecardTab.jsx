import { useEffect, useState } from "react";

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
        <div className="h-10 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-48 animate-pulse rounded-xl bg-slate-900" />
      </div>
    );
  }

  if (error && !scorecard) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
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
      <div className="flex gap-2" role="tablist" aria-label="Innings selector">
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
              className={`flex-1 rounded-xl border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                  : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-semibold truncate">
                {data?.battingTeam || `Innings ${num}`}
              </div>
              <div className="mt-0.5 tabular-nums text-[11px] opacity-90">
                {data && (data.legalBalls > 0 || data.runs > 0)
                  ? `${data.runs}/${data.wickets} (${data.overs} ov)`
                  : "Yet to bat"}
              </div>
            </button>
          );
        })}
      </div>

      {!inn || (inn.batters.length === 0 && inn.bowlers.length === 0) ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
          Innings {selectedInn} has not started yet.
        </div>
      ) : (
        <>
          {/* Batting table */}
          <section className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Batting — {inn.battingTeam}
              </h2>
              <span className="text-xs font-bold tabular-nums text-white">
                {inn.runs}/{inn.wickets} ({inn.overs})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Batter</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">B</th>
                    <th className="px-2 py-2 text-right font-semibold">4s</th>
                    <th className="px-2 py-2 text-right font-semibold">6s</th>
                    <th className="px-3 py-2 text-right font-semibold">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {inn.batters.map((b) => (
                    <tr key={b.name}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-white">{b.name}</div>
                        <div className="text-[11px] text-slate-500">{b.dismissal}</div>
                      </td>
                      <td className="px-2 py-2 text-right font-bold tabular-nums text-white">{b.runs}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-slate-300">{b.balls}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-sky-300">{b.fours}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-amber-300">{b.sixes}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-300">
                        {b.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/40 px-3 py-2 text-xs text-slate-300">
              <span>
                Extras: <strong className="text-white">{inn.extras.total}</strong>{" "}
                <span className="text-slate-500">
                  (wd {inn.extras.wide}, nb {inn.extras.noball}, b {inn.extras.bye}, lb {inn.extras.legbye})
                </span>
              </span>
              <span className="tabular-nums">
                RR <strong className="text-emerald-400">{inn.runRate.toFixed(2)}</strong>
              </span>
            </div>
          </section>

          {/* Bowling table */}
          <section className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
            <div className="border-b border-slate-800 px-3 py-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Bowling — {inn.bowlingTeam}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Bowler</th>
                    <th className="px-2 py-2 text-right font-semibold">O</th>
                    <th className="px-2 py-2 text-right font-semibold">R</th>
                    <th className="px-2 py-2 text-right font-semibold">W</th>
                    <th className="px-3 py-2 text-right font-semibold">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name}>
                      <td className="px-3 py-2 font-medium text-white">{bw.name}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-slate-300">{bw.overs}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-slate-300">{bw.runs}</td>
                      <td className="px-2 py-2 text-right font-bold tabular-nums text-rose-300">
                        {bw.wickets}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-300">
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
            <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Fall of Wickets
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {inn.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicket}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-[11px] tabular-nums text-slate-300"
                  >
                    <strong className="text-rose-300">
                      {fow.runs}-{fow.wicket}
                    </strong>{" "}
                    {fow.batter} ({fow.overs})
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
