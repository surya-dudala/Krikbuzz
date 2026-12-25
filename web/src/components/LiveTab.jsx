import { useMemo, useState } from "react";
import BallBadge from "./BallBadge.jsx";
import RunsPerOverChart from "./RunsPerOverChart.jsx";
import ThisOverCard from "./ThisOverCard.jsx";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "wickets", label: "Wickets" },
  { id: "boundaries", label: "Boundaries" }
];

function getRowAccent(ball) {
  if (ball.isWicket) return "border-l-2 border-l-red-500 border-neutral-800 bg-red-950/15";
  if (ball.extraType) return "border-l-2 border-l-amber-500 border-neutral-800 bg-[#11141a]";
  if (ball.runsBat === 4 || ball.runsBat === 6) {
    return "border-l-2 border-l-emerald-500 border-neutral-800 bg-emerald-950/15";
  }
  return "border-neutral-800 bg-[#11141a]";
}

export default function LiveTab({ scorecard, balls, loading, error, onRetry }) {
  const [filter, setFilter] = useState("all");

  const filteredFeed = useMemo(() => {
    const rev = [...balls].reverse();
    if (filter === "wickets") return rev.filter((b) => b.isWicket);
    if (filter === "boundaries") return rev.filter((b) => b.runsBat === 4 || b.runsBat === 6);
    return rev;
  }, [balls, filter]);

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-24 animate-pulse rounded-lg bg-neutral-900" />
        <div className="h-28 animate-pulse rounded-lg bg-neutral-900" />
        <div className="h-16 animate-pulse rounded-lg bg-neutral-900" />
      </div>
    );
  }

  if (error && balls.length === 0) {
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

  const inn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  const striker = inn?.batters.find((b) => b.name === inn.currentStriker);
  const nonStriker = inn?.batters.find((b) => b.name === inn.currentNonStriker);
  const bowler = inn?.bowlers.find((bw) => bw.name === inn.currentBowler);

  return (
    <div className="space-y-4">
      {/* Mobile This Over (desktop shows it in the right sidebar) */}
      <div className="lg:hidden">
        <ThisOverCard balls={balls} />
      </div>

      {/* Crease & bowler summary */}
      {inn && (striker || nonStriker || bowler) && (
        <section
          aria-label="Current batters and bowler"
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="rounded-lg border border-neutral-800 bg-[#11141a] p-3.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              At the crease
            </h2>
            <div className="mt-2 space-y-1.5 text-sm">
              {[striker, nonStriker].filter(Boolean).map((b, idx) => (
                <div
                  key={b.name}
                  className="flex items-center justify-between gap-2 rounded px-2 py-1 odd:bg-neutral-900/60"
                >
                  <span className="truncate font-medium text-white">
                    {b.name}
                    {idx === 0 && (
                      <span className="ml-1 text-emerald-400" aria-label="on strike">*</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-neutral-400">
                    <strong className="text-sm font-semibold text-white">{b.runs}</strong> ({b.balls})
                    <span className="ml-2">SR {b.strikeRate.toFixed(0)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {bowler && (
            <div className="rounded-lg border border-neutral-800 bg-[#11141a] p-3.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Current bowler
              </h2>
              <div className="mt-2 rounded bg-neutral-900/60 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-white">{bowler.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-neutral-400">
                    <strong className="text-sm font-semibold text-white">
                      {bowler.wickets}/{bowler.runs}
                    </strong>{" "}
                    ({bowler.overs})
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-neutral-500">
                  <span>Econ {bowler.economy.toFixed(2)}</span>
                  <span>WD {bowler.wides} · NB {bowler.noballs}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SVG runs-per-over chart with wicket markers */}
      <RunsPerOverChart balls={balls} />

      {/* Commentary feed with All / Wickets / Boundaries filter */}
      <section aria-label="Ball by ball commentary" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Commentary
          </h2>
          <div className="flex items-center gap-1" role="group" aria-label="Filter commentary">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    active
                      ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                      : "border-neutral-800 bg-[#11141a] text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredFeed.length === 0 ? (
          <div className="rounded-lg border border-neutral-800 bg-[#11141a] p-6 text-center text-xs text-neutral-400">
            {filter === "all"
              ? "Waiting for the next delivery..."
              : `No ${filter} in the latest deliveries yet.`}
          </div>
        ) : (
          <ol className="space-y-1.5">
            {filteredFeed.map((ball) => (
              <li
                key={ball.seq}
                className={`rounded-lg border p-3 ${getRowAccent(ball)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex w-10 shrink-0 flex-col items-center gap-1">
                    <span className="text-[11px] font-medium tabular-nums text-neutral-500">
                      {ball.over - 1}.{ball.ballInOver}
                    </span>
                    <BallBadge ball={ball} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-neutral-300">
                        {ball.bowler} to {ball.batsman}
                      </span>
                      {ball.commentarySource === "ai" && (
                        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-400">
                          AI
                        </span>
                      )}
                      <span className="ml-auto text-[10px] tabular-nums text-neutral-600">
                        #{ball.seq}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-100">
                      {ball.commentary}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
