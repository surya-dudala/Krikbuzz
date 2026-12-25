export default function LeaderboardTab({ leaderboard, loading, error, onRetry, compact = false }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-12 animate-pulse rounded-lg bg-neutral-900" />
        <div className="h-12 animate-pulse rounded-lg bg-neutral-900" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-lg border border-red-500/40 bg-red-950/20 p-5 text-center">
        <p className="text-sm text-red-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-emerald-400"
        >
          Retry
        </button>
      </div>
    );
  }

  const rows = compact ? leaderboard.slice(0, 5) : leaderboard;

  return (
    <section className="overflow-hidden rounded-lg border border-neutral-700 bg-[#0e1014]">
      <div className="flex items-center justify-between border-b border-neutral-700 px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-white">
          {compact ? "Leaderboard" : "Prediction Leaderboard"}
        </h2>
        <span className="text-[11px] text-neutral-300">All cycles</span>
      </div>

      {rows.length === 0 ? (
        <p className="p-6 text-center text-xs text-neutral-200">
          No scored predictions yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-700 bg-[#050506] text-[10px] uppercase tracking-wider text-neutral-300">
              <tr>
                <th className="w-12 px-3.5 py-2 font-semibold">#</th>
                <th className="px-2 py-2 font-semibold">Fan</th>
                <th className="px-2 py-2 text-right font-semibold">Exact</th>
                <th className="px-3.5 py-2 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {rows.map((row) => (
                <tr key={row.userId} className={row.rank === 1 ? "bg-[#0c1a15]" : ""}>
                  <td className={`px-3.5 py-2.5 font-bold tabular-nums ${row.rank <= 3 ? "text-emerald-400" : "text-neutral-200"}`}>
                    {row.rank}
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-white">{row.name}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-neutral-200">
                    {row.exactHits}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-white">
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
