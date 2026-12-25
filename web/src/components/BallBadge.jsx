export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}nb` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}b`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}lb`;
  return String(ball.runsBat);
}

// High-contrast solid broadcast palette: deep green boundaries, solid red wickets, solid amber extras.
export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "border-red-500 bg-red-600 text-white";
  }
  if (ball.extraType === "wide" || ball.extraType === "noball" || ball.extraType === "bye" || ball.extraType === "legbye") {
    return "border-amber-400 bg-amber-500 text-neutral-950";
  }
  if (ball.runsBat === 4 || ball.runsBat === 6) {
    return "border-emerald-500 bg-emerald-700 text-white";
  }
  if (ball.runsBat === 0) {
    return "border-neutral-600 bg-neutral-900 text-neutral-200";
  }
  return "border-neutral-500 bg-neutral-800 text-white";
}

export default function BallBadge({ ball, size = "md", selected = false }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[2rem] h-8 px-1.5 text-[11px]"
      : "min-w-[2.25rem] h-8 px-2 text-xs";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded border font-bold tabular-nums tracking-tight ${sizeClass} ${getBallBadgeClasses(ball)} ${
        selected ? "ring-2 ring-white" : ""
      }`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
