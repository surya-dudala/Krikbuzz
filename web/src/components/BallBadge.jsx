export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}WD` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}+NB` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}B`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}LB`;
  return String(ball.runsBat);
}

// Required palette: dot=grey, 1-3=blue, 4=green, 6=purple, wicket=red, wide/no-ball=amber.
export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "bg-gradient-to-br from-red-500 to-rose-700 text-white border-red-300/80 shadow-sm shadow-red-500/40";
  }
  if (ball.runsBat === 6) {
    return "bg-gradient-to-br from-purple-400 via-violet-500 to-fuchsia-600 text-white border-purple-200/80 shadow-sm shadow-purple-500/40";
  }
  if (ball.runsBat === 4) {
    return "bg-gradient-to-br from-emerald-400 to-green-600 text-slate-950 border-emerald-200/80 shadow-sm shadow-emerald-500/40";
  }
  if (ball.extraType === "wide" || ball.extraType === "noball") {
    return "bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 border-amber-200/80 shadow-sm shadow-amber-500/30";
  }
  if (ball.extraType === "bye" || ball.extraType === "legbye") {
    return "bg-gradient-to-br from-sky-500 to-blue-700 text-white border-sky-300/70";
  }
  if (ball.runsBat === 0 && ball.totalRuns === 0) {
    return "bg-slate-600 text-slate-100 border-slate-400/60";
  }
  return "bg-gradient-to-br from-blue-500 to-sky-600 text-white border-blue-300/70 shadow-sm shadow-blue-500/30";
}

export default function BallBadge({ ball, size = "md", animate = false }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[2rem] h-8 px-1.5 text-[11px] rounded-full"
      : size === "lg"
        ? "min-w-[2.6rem] h-10 px-2.5 text-xs sm:text-sm rounded-full"
        : "min-w-[2.3rem] h-9 px-2 text-xs rounded-full";

  return (
    <span
      title={ball.commentary || getBallLabel(ball)}
      className={`inline-flex shrink-0 items-center justify-center border font-black tracking-tight tabular-nums ${sizeClass} ${getBallBadgeClasses(ball)} ${animate ? "kb-ball-pop" : ""}`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
