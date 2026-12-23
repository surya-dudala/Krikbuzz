export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}+NB` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}B`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}LB`;
  return String(ball.runsBat);
}

export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "bg-rose-500 text-white border-rose-400 shadow-sm shadow-rose-500/30";
  }
  if (ball.runsBat === 6) {
    return "bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-400/30";
  }
  if (ball.runsBat === 4) {
    return "bg-sky-500 text-white border-sky-400 shadow-sm shadow-sky-500/30";
  }
  if (ball.extraType === "wide" || ball.extraType === "noball") {
    return "bg-violet-500/20 text-violet-200 border-violet-500/50";
  }
  if (ball.runsBat === 0 && ball.totalRuns === 0) {
    return "bg-slate-800 text-slate-300 border-slate-700";
  }
  return "bg-emerald-500/15 text-emerald-200 border-emerald-500/40";
}

export default function BallBadge({ ball, size = "md" }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[2rem] h-7 px-1.5 text-xs"
      : "min-w-[2.5rem] h-9 px-2 text-xs sm:text-sm";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-bold tracking-tight tabular-nums shrink-0 ${sizeClass} ${getBallBadgeClasses(ball)}`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
