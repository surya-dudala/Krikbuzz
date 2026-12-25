const TEAM_STYLES = {
  "Coastal Royals": {
    code: "CR",
    gradient: "from-sky-400 via-sky-500 to-blue-700",
    ring: "ring-sky-400/40",
    text: "text-sky-300",
    bar: "from-sky-500 to-cyan-300"
  },
  "Deccan Strikers": {
    code: "DS",
    gradient: "from-amber-300 via-amber-500 to-orange-600",
    ring: "ring-amber-400/40",
    text: "text-amber-300",
    bar: "from-orange-500 to-amber-300"
  }
};

export function getTeamStyle(teamName) {
  if (teamName && TEAM_STYLES[teamName]) return TEAM_STYLES[teamName];
  const initials = (teamName || "TM")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return {
    code: initials || "TM",
    gradient: "from-emerald-400 to-teal-700",
    ring: "ring-emerald-400/40",
    text: "text-emerald-300",
    bar: "from-emerald-500 to-teal-300"
  };
}

export default function TeamBadge({ team, size = "md" }) {
  const style = getTeamStyle(team);
  const sizeClass =
    size === "sm"
      ? "h-6 w-6 text-[10px] rounded-md"
      : size === "lg"
        ? "h-11 w-11 text-sm rounded-xl"
        : "h-8 w-8 text-xs rounded-lg";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br font-black tracking-tight text-slate-950 ring-1 shadow-md shadow-black/30 ${style.gradient} ${style.ring} ${sizeClass}`}
    >
      {style.code}
    </span>
  );
}
