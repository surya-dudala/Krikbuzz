function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 text-xs font-black text-slate-950 shadow-sm shadow-amber-400/40">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-xs font-black text-slate-950">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-200 via-orange-400 to-amber-700 text-xs font-black text-slate-950">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-800 bg-slate-950 text-xs font-bold tabular-nums text-slate-400">
      {rank}
    </span>
  );
}

function getRowBg(rank) {
  if (rank === 1) return "bg-amber-500/10";
  if (rank === 2) return "bg-slate-400/5";
  if (rank === 3) return "bg-orange-500/5";
  return "";
}

export default function LeaderboardTab({ leaderboard, loading, error, onRetry, compact = false }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-12 animate-pulse rounded-2xl bg-slate-900" />
        <div className="h-12 animate-pulse rounded-2xl bg-slate-900" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
        <p className="text-sm font-semibold text-rose-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
        >
          Retry
        </button>
      </div>
    );
  }

  const rows = compact ? leaderboard.slice(0, 5) : leaderboard;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-black/25">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          {compact ? "Top Predictors" : "Prediction Leaderboard"}
        </h2>
        <span className="text-[11px] text-slate-400">Live · All cycles</span>
      </div>

      {rows.length === 0 ? (
        <p className="p-6 text-center text-xs text-slate-400">
          No scored predictions yet. Predict an over to climb the board!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3.5 py-2 font-semibold w-12">Rank</th>
                <th className="px-2 py-2 font-semibold">Fan</th>
                <th className="px-2 py-2 text-right font-semibold">Exact</th>
                <th className="px-3.5 py-2 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((row) => (
                <tr key={row.userId} className={getRowBg(row.rank)}>
                  <td className="px-3.5 py-2.5">
                    <RankBadge rank={row.rank} />
                  </td>
                  <td className="px-2 py-2.5">
                    <span className={`font-semibold ${row.rank <= 3 ? "text-white" : "text-slate-200"}`}>
                      {row.name}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-emerald-300 font-semibold">
                    {row.exactHits}
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-sm font-extrabold tabular-nums text-white">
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
