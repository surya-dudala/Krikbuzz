const TEAM_STYLES = {
  "Coastal Royals": {
    code: "CR",
    gradient: "from-teal-300 via-cyan-400 to-blue-600",
    headerBg: "from-teal-600 via-cyan-700 to-blue-800",
    ring: "ring-cyan-200/60",
    text: "text-cyan-100",
    bar: "from-teal-300 via-cyan-300 to-blue-300"
  },
  "Deccan Strikers": {
    code: "DS",
    gradient: "from-amber-300 via-orange-500 to-red-600",
    headerBg: "from-orange-500 via-orange-600 to-red-700",
    ring: "ring-amber-200/60",
    text: "text-amber-100",
    bar: "from-yellow-300 via-orange-300 to-red-300"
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
    gradient: "from-blue-400 via-indigo-500 to-purple-600",
    headerBg: "from-blue-700 via-indigo-700 to-purple-800",
    ring: "ring-indigo-200/50",
    text: "text-indigo-100",
    bar: "from-cyan-300 to-purple-300"
  };
}

export default function TeamBadge({ team, size = "md" }) {
  const style = getTeamStyle(team);
  const sizeClass =
    size === "sm"
      ? "h-6 w-6 text-[10px] rounded-md"
      : size === "lg"
        ? "h-12 w-12 text-base rounded-2xl"
        : "h-8 w-8 text-xs rounded-lg";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br font-black tracking-tight text-slate-950 ring-2 shadow-lg shadow-black/30 ${style.gradient} ${style.ring} ${sizeClass}`}
    >
      {style.code}
    </span>
  );
}
