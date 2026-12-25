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
      ? "h-6 w-6 text-[10px]"
      : size === "lg"
        ? "h-10 w-10 text-xs"
        : "h-8 w-8 text-[11px]";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md border font-bold tracking-wider ${sizeClass} ${
        active
          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-400"
          : "border-neutral-700 bg-neutral-900 text-neutral-300"
      }`}
    >
      {code}
    </span>
  );
}
