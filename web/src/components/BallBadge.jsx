export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}nb` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}b`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}lb`;
  return String(ball.runsBat);
}

// Restrained broadcast palette: neutral base, green accent for boundaries, red wickets, amber extras.
export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "border-red-500/70 bg-red-500/20 text-red-300";
  }
  if (ball.extraType === "wide" || ball.extraType === "noball" || ball.extraType === "bye" || ball.extraType === "legbye") {
    return "border-amber-500/60 bg-amber-500/15 text-amber-300";
  }
  if (ball.runsBat === 4 || ball.runsBat === 6) {
    return "border-emerald-500/70 bg-emerald-500/20 text-emerald-300";
  }
  if (ball.runsBat === 0) {
    return "border-neutral-700 bg-neutral-900 text-neutral-400";
  }
  return "border-neutral-600 bg-neutral-800 text-white";
}

export default function BallBadge({ ball, size = "md", selected = false }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[2rem] h-8 px-1.5 text-[11px]"
      : "min-w-[2.25rem] h-8 px-2 text-xs";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded border font-semibold tabular-nums tracking-tight ${sizeClass} ${getBallBadgeClasses(ball)} ${
        selected ? "ring-2 ring-white/80" : ""
      }`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
