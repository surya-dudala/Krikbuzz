import { useEffect, useState } from "react";
import BallBadge from "./BallBadge.jsx";

export default function ThisOverCard({ balls }) {
  const [selectedSeq, setSelectedSeq] = useState(null);

  const latest = balls && balls.length > 0 ? balls[balls.length - 1] : null;
  const currentOverBalls = latest
    ? balls.filter(
        (b) => b.cycle === latest.cycle && b.innings === latest.innings && b.over === latest.over
      )
    : [];

  // Clear selection when the over rolls over so stale details aren't shown.
  useEffect(() => {
    if (selectedSeq !== null && !currentOverBalls.some((b) => b.seq === selectedSeq)) {
      setSelectedSeq(null);
    }
  }, [selectedSeq, currentOverBalls]);

  if (!latest) return null;

  const legalCount = currentOverBalls.filter((b) => b.isLegal).length;
  const overRuns = currentOverBalls.reduce((sum, b) => sum + b.totalRuns, 0);
  const remainingSlots = Math.max(0, 6 - legalCount);
  const selectedBall = currentOverBalls.find((b) => b.seq === selectedSeq) || null;

  return (
    <section
      aria-label="This over"
      className="rounded-lg border border-neutral-700 bg-[#0e1014] p-3.5"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="shrink-0 text-xs font-bold uppercase tracking-wider text-white">
            This Over · {latest.over}
          </h2>
          <span className="truncate text-[11px] text-neutral-300">{latest.bowler}</span>
        </div>
        <span className="shrink-0 rounded border border-neutral-600 bg-neutral-900 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
          {overRuns} {overRuns === 1 ? "run" : "runs"}
        </span>
      </div>

      <div className="kb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {currentOverBalls.map((ball) => {
          const isSelected = selectedSeq === ball.seq;
          return (
            <button
              key={ball.seq}
              type="button"
              onClick={() => setSelectedSeq(isSelected ? null : ball.seq)}
              aria-pressed={isSelected}
              aria-label={`Over ${ball.over - 1}.${ball.ballInOver}: ${ball.commentary}`}
              className="shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <BallBadge ball={ball} size="sm" selected={isSelected} />
            </button>
          );
        })}
        {Array.from({ length: remainingSlots }, (_, idx) => (
          <span
            key={`empty-${idx}`}
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-dashed border-neutral-600 text-[10px] font-medium tabular-nums text-neutral-300"
          >
            {legalCount + idx + 1}
          </span>
        ))}
      </div>

      {selectedBall ? (
        <div className="mt-3 rounded border border-neutral-700 bg-[#050506] p-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-white">
              {selectedBall.over - 1}.{selectedBall.ballInOver} · {selectedBall.bowler} to {selectedBall.batsman}
            </span>
            <button
              type="button"
              onClick={() => setSelectedSeq(null)}
              className="text-[11px] font-medium text-neutral-300 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400"
            >
              Close
            </button>
          </div>
          <p className="mt-1 leading-relaxed text-neutral-100">{selectedBall.commentary}</p>
          <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] tabular-nums text-neutral-300">
            <span>Bat: {selectedBall.runsBat}</span>
            <span>Extras: {selectedBall.runsExtra}{selectedBall.extraType ? ` (${selectedBall.extraType})` : ""}</span>
            <span>Total: {selectedBall.totalRuns}</span>
            {selectedBall.commentarySource === "ai" && (
              <span className="font-semibold text-emerald-400">AI</span>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-neutral-300">
          Tap any ball above to see delivery details.
        </p>
      )}
    </section>
  );
}
