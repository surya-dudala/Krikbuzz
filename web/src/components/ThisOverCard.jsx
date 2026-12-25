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
      className="rounded-2xl border border-slate-800/90 bg-slate-900/85 p-3.5 shadow-lg shadow-black/25"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            This Over · {latest.over}
          </h2>
          <span className="truncate text-[11px] text-slate-400">
            {latest.bowler}
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-300">
          {overRuns} {overRuns === 1 ? "run" : "runs"}
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 kb-no-scrollbar">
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
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-700/90 bg-slate-950/40 text-[10px] text-slate-600"
          >
            {legalCount + idx + 1}
          </span>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-700" />Dot</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500/60" />Runs</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-500" />4</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />6</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />W</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-500" />WD</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-fuchsia-500" />NB</span>
      </div>
    </section>
  );
}
