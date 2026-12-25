export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}+NB` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}B`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}LB`;
  if (ball.runsBat === 0 && ball.totalRuns === 0) return "•";
  return String(ball.runsBat);
}

export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "bg-gradient-to-br from-rose-400 to-rose-600 text-white border-rose-300/70 shadow-sm shadow-rose-500/40";
  }
  if (ball.runsBat === 6) {
    return "bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 border-amber-200/80 shadow-sm shadow-amber-400/40";
  }
  if (ball.runsBat === 4) {
    return "bg-gradient-to-br from-sky-400 to-blue-600 text-white border-sky-300/70 shadow-sm shadow-sky-500/40";
  }
  if (ball.extraType === "wide") {
    return "bg-violet-500/25 text-violet-200 border-violet-400/60";
  }
  if (ball.extraType === "noball") {
    return "bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/60";
  }
  if (ball.extraType === "bye" || ball.extraType === "legbye") {
    return "bg-teal-500/20 text-teal-200 border-teal-400/50";
  }
  if (ball.runsBat === 0 && ball.totalRuns === 0) {
    return "bg-slate-800/90 text-slate-300 border-slate-700";
  }
  return "bg-emerald-500/20 text-emerald-200 border-emerald-400/50";
}

export default function BallBadge({ ball, size = "md", animate = false }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[1.95rem] h-8 px-1.5 text-[11px] rounded-full"
      : size === "lg"
        ? "min-w-[2.6rem] h-10 px-2.5 text-xs sm:text-sm rounded-full"
        : "min-w-[2.25rem] h-9 px-2 text-xs rounded-full";

  return (
    <span
      title={ball.commentary || getBallLabel(ball)}
      className={`inline-flex shrink-0 items-center justify-center border font-extrabold tracking-tight tabular-nums ${sizeClass} ${getBallBadgeClasses(ball)} ${animate ? "kb-ball-pop" : ""}`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
