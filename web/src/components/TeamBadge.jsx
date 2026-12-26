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

export default function TeamBadge({ team, active = false, onAccent = false, size = "md" }) {
  const code = getTeamCode(team);
  const sizeClass =
    size === "sm"
      ? "h-6 w-6 text-[10px]"
      : size === "lg"
        ? "h-11 w-11 text-xs"
        : "h-8 w-8 text-[11px]";

  const colorClass = onAccent
    ? "border-kb-accent-divider bg-kb-accent-track text-kb-on-accent"
    : active
      ? "border-kb-accent bg-kb-accent text-kb-on-accent"
      : "border-kb-border-strong bg-kb-raised text-kb-text";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border font-bold tracking-wider ${sizeClass} ${colorClass}`}
    >
      {code}
    </span>
  );
}
