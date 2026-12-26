const TEAM_CODES = {
  "Coastal Royals": "CR",
  "Deccan Strikers": "DS"
};

export function getTeamCode(teamName) {
  if (teamName && TEAM_CODES[teamName]) return TEAM_CODES[teamName];
  return (teamName || "TM")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function TeamBadge({ team, active = false, size = "md" }) {
  const code = getTeamCode(team);
  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-[10px]"
      : size === "lg"
        ? "h-12 w-12 text-sm"
        : "h-9 w-9 text-xs";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border font-bold tracking-wider transition-colors ${sizeClass} ${
        active
          ? "border-kb-accent/50 bg-kb-accent-surface text-kb-accent"
          : "border-kb-border bg-kb-raised text-kb-secondary"
      }`}
    >
      {code}
    </span>
  );
}
