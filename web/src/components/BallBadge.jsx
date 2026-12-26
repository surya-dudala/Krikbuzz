export function getBallLabel(ball) {
  if (ball.isWicket) return "W";
  if (ball.extraType === "wide") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "WD";
  if (ball.extraType === "noball") return ball.runsBat > 0 ? `${ball.runsBat}nb` : "NB";
  if (ball.extraType === "bye") return `${ball.totalRuns}b`;
  if (ball.extraType === "legbye") return `${ball.totalRuns}lb`;
  return String(ball.runsBat);
}

export function getBallBadgeClasses(ball) {
  if (ball.isWicket) {
    return "border-kb-danger bg-kb-danger text-kb-on-danger";
  }
  if (
    ball.extraType === "wide" ||
    ball.extraType === "noball" ||
    ball.extraType === "bye" ||
    ball.extraType === "legbye"
  ) {
    return "border-kb-gold/60 bg-kb-gold-surface text-kb-gold";
  }
  if (ball.runsBat === 6) {
    return "border-kb-gold bg-kb-gold text-kb-on-gold";
  }
  if (ball.runsBat === 4) {
    return "border-kb-teal bg-kb-teal text-kb-on-teal";
  }
  if (ball.runsBat === 0) {
    return "border-kb-border bg-kb-raised text-kb-secondary";
  }
  return "border-kb-border-strong bg-kb-raised text-kb-text";
}

export default function BallBadge({ ball, size = "md", selected = false }) {
  const sizeClass =
    size === "sm"
      ? "min-w-[2rem] h-8 px-1.5 text-[11px]"
      : "min-w-[2.25rem] h-8 px-2 text-xs";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-bold tabular-nums tracking-tight transition-transform ${sizeClass} ${getBallBadgeClasses(ball)} ${
        selected ? "ring-2 ring-kb-text ring-offset-1 ring-offset-kb-surface" : ""
      }`}
    >
      {getBallLabel(ball)}
    </span>
  );
}
