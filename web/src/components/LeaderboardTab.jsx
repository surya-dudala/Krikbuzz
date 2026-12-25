function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600 text-xs font-black text-slate-950 shadow-md shadow-amber-400/40 ring-2 ring-yellow-200/80">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-white via-slate-300 to-slate-500 text-xs font-black text-slate-950 shadow-md shadow-slate-300/30 ring-2 ring-slate-200/70">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-200 via-amber-500 to-orange-800 text-xs font-black text-slate-950 shadow-md shadow-orange-500/35 ring-2 ring-orange-200/70">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo-400/30 bg-slate-950 text-xs font-bold tabular-nums text-indigo-200">
      {rank}
    </span>
  );
}

function getRowBg(rank) {
  if (rank === 1) return "bg-gradient-to-r from-yellow-500/25 via-amber-500/15 to-transparent";
  if (rank === 2) return "bg-gradient-to-r from-slate-300/20 via-slate-400/10 to-transparent";
  if (rank === 3) return "bg-gradient-to-r from-orange-500/20 via-amber-700/12 to-transparent";
  return "";
}

export default function LeaderboardTab({ leaderboard, loading, error, onRetry, compact = false }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-12 animate-pulse rounded-2xl bg-indigo-950/60" />
        <div className="h-12 animate-pulse rounded-2xl bg-indigo-950/60" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/50 bg-rose-950/40 p-5 text-center">
        <p className="text-sm font-semibold text-rose-100">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-gradient-to-r from-rose-500 to-red-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110"
        >
          Retry
        </button>
      </div>
    );
  }

  const rows = compact ? leaderboard.slice(0, 5) : leaderboard;

  return (
    <section className="overflow-hidden rounded-2xl border border-yellow-400/30 bg-slate-900/75 shadow-lg shadow-black/30 backdrop-blur">
      <div className="flex items-center justify-between border-b border-yellow-400/20 bg-gradient-to-r from-amber-950/50 via-yellow-950/35 to-slate-950/60 px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-yellow-200">
          {compact ? "Top Predictors" : "Prediction Leaderboard"}
        </h2>
        <span className="text-[11px] text-indigo-200/70">Live · All cycles</span>
      </div>

      {rows.length === 0 ? (
        <p className="p-6 text-center text-xs text-indigo-200/70">
          No scored predictions yet. Predict an over to climb the board!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-indigo-200/70">
              <tr>
                <th className="w-14 px-3.5 py-2 font-bold">Rank</th>
                <th className="px-2 py-2 font-bold">Fan</th>
                <th className="px-2 py-2 text-right font-bold">Exact</th>
                <th className="px-3.5 py-2 text-right font-bold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-500/15">
              {rows.map((row) => (
                <tr key={row.userId} className={getRowBg(row.rank)}>
                  <td className="px-3.5 py-2.5">
                    <RankBadge rank={row.rank} />
                  </td>
                  <td className="px-2 py-2.5">
                    <span className={`font-bold ${row.rank <= 3 ? "text-white" : "text-indigo-100"}`}>
                      {row.name}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right font-bold tabular-nums text-emerald-300">
                    {row.exactHits}
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-sm font-black tabular-nums text-white">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
