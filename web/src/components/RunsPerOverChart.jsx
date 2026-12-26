import { useMemo, useState } from "react";

// Pure SVG runs-per-over bar chart with wicket markers and tap/hover detail readout.
export default function RunsPerOverChart({ balls }) {
  const [selectedOver, setSelectedOver] = useState(null);

  const overs = useMemo(() => {
    if (!balls || balls.length === 0) return [];
    const latest = balls[balls.length - 1];
    const map = new Map();

    for (const ball of balls) {
      if (ball.cycle !== latest.cycle || ball.innings !== latest.innings) continue;
      let entry = map.get(ball.over);
      if (!entry) {
        entry = { over: ball.over, runs: 0, wickets: 0, legalBalls: 0, bowler: ball.bowler };
        map.set(ball.over, entry);
      }
      entry.runs += ball.totalRuns;
      if (ball.isWicket) entry.wickets += 1;
      if (ball.isLegal) entry.legalBalls += 1;
    }

    return [...map.values()].sort((a, b) => a.over - b.over).slice(-12);
  }, [balls]);

  if (overs.length === 0) return null;

  const maxRuns = Math.max(12, ...overs.map((o) => o.runs));
  const chartHeight = 114;
  const topPad = 20;
  const bottomPad = 22;
  const plotHeight = chartHeight - topPad - bottomPad;
  const colWidth = 34;
  const chartWidth = Math.max(280, overs.length * colWidth + 16);

  const active =
    overs.find((o) => o.over === selectedOver) || overs[overs.length - 1];

  return (
    <section
      aria-label="Runs per over chart"
      className="rounded-xl border border-kb-border bg-kb-surface p-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
          Runs Per Over
        </h2>
        {active && (
          <span className="text-[11px] tabular-nums text-kb-secondary">
            Over {active.over}:{" "}
            <strong className="text-kb-text">{active.runs} runs</strong>
            {active.wickets > 0 && (
              <strong className="ml-1.5 text-kb-danger">
                · {active.wickets} wkt{active.wickets === 1 ? "" : "s"}
              </strong>
            )}
          </span>
        )}
      </div>

      <div className="overflow-x-auto kb-no-scrollbar">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-[118px] w-full min-w-[260px]"
          role="img"
          aria-label="Bar chart of runs scored per recent over with markers for wickets"
        >
          {/* Baseline */}
          <line
            x1="8"
            y1={topPad + plotHeight}
            x2={chartWidth - 8}
            y2={topPad + plotHeight}
            stroke="var(--kb-border)"
            strokeWidth="1"
          />

          {overs.map((entry, idx) => {
            const xCenter = 16 + idx * colWidth + colWidth / 2 - 4;
            const barW = 18;
            const barH = entry.runs > 0 ? Math.max(4, (entry.runs / maxRuns) * plotHeight) : 2;
            const yTop = topPad + plotHeight - barH;
            const isSelected = active && active.over === entry.over;

            return (
              <g
                key={entry.over}
                role="button"
                tabIndex={0}
                aria-label={`Over ${entry.over}: ${entry.runs} runs, ${entry.wickets} wickets`}
                onClick={() => setSelectedOver(entry.over)}
                onMouseEnter={() => setSelectedOver(entry.over)}
                onFocus={() => setSelectedOver(entry.over)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedOver(entry.over);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {/* Invisible wider hit target for easy mobile taps */}
                <rect
                  x={xCenter - colWidth / 2}
                  y="0"
                  width={colWidth}
                  height={chartHeight}
                  fill="transparent"
                />

                <rect
                  x={xCenter - barW / 2}
                  y={yTop}
                  width={barW}
                  height={barH}
                  rx="3"
                  fill={
                    isSelected
                      ? "var(--kb-accent)"
                      : entry.runs >= 11
                        ? "var(--kb-accent-2)"
                        : "var(--kb-border-strong)"
                  }
                />

                {/* Wicket marker dot(s) */}
                {entry.wickets > 0 &&
                  Array.from({ length: Math.min(entry.wickets, 3) }, (_, wIdx) => (
                    <circle
                      key={wIdx}
                      cx={xCenter}
                      cy={Math.max(5, yTop - 6 - wIdx * 6)}
                      r="3"
                      fill="var(--kb-danger)"
                    />
                  ))}

                <text
                  x={xCenter}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isSelected ? "var(--kb-text)" : "var(--kb-text-secondary)"}
                  className="tabular-nums"
                >
                  {entry.over}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-kb-secondary">
        <span>Tap or hover an over bar</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-kb-teal" aria-hidden="true" />
            11+ runs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-kb-danger" aria-hidden="true" />
            Wicket
          </span>
        </div>
      </div>
    </section>
  );
}
