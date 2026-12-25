import BallBadge from "./BallBadge.jsx";

export default function ThisOverCard({ balls }) {
  if (!balls || balls.length === 0) return null;

  const latest = balls[balls.length - 1];
  const currentOverBalls = balls.filter(
    (b) => b.cycle === latest.cycle && b.innings === latest.innings && b.over === latest.over
  );
  const legalCount = currentOverBalls.filter((b) => b.isLegal).length;
  const overRuns = currentOverBalls.reduce((sum, b) => sum + b.totalRuns, 0);
  const remainingSlots = Math.max(0, 6 - legalCount);

  return (
    <section
      aria-label="This over"
      className="rounded-2xl border border-indigo-500/30 bg-slate-900/75 p-3.5 shadow-lg shadow-black/30 backdrop-blur"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
            This Over · {latest.over}
          </h2>
          <span className="truncate text-[11px] text-slate-300">
            {latest.bowler}
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-cyan-200">
          {overRuns} {overRuns === 1 ? "run" : "runs"}
        </span>
      </div>

      <div className="kb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {currentOverBalls.map((ball, idx) => (
          <BallBadge
            key={ball.seq}
            ball={ball}
            size="sm"
            animate={idx === currentOverBalls.length - 1}
          />
        ))}
        {Array.from({ length: remainingSlots }, (_, idx) => (
          <span
            key={`empty-${idx}`}
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-indigo-400/35 bg-slate-950/50 text-[10px] font-semibold text-indigo-300/60"
          >
            {legalCount + idx + 1}
          </span>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-300">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-500" />0 Dot</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" />1–3</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />4</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-purple-500" />6</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-500" />W</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />WD/NB</span>
      </div>
    </section>
  );
}
