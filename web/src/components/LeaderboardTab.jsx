export default function LeaderboardTab({ leaderboard, loading, error, onRetry }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-12 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-12 animate-pulse rounded-xl bg-slate-900" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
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

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Prediction Leaderboard
        </h2>
        <span className="text-[11px] text-slate-500">Live across all cycles</span>
      </div>

      {leaderboard.length === 0 ? (
        <p className="p-6 text-center text-sm text-slate-400">
          No scored predictions yet. Predict an over to climb the board!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-3 py-2 font-semibold">Fan</th>
                <th className="px-2 py-2 text-right font-semibold">Exact</th>
                <th className="px-3 py-2 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {leaderboard.map((row) => (
                <tr key={row.userId}>
                  <td className="px-3 py-2.5 font-bold tabular-nums text-slate-300">
                    {row.rank === 1 ? (
                      <span className="text-amber-300">1</span>
                    ) : row.rank === 2 ? (
                      <span className="text-slate-200">2</span>
                    ) : row.rank === 3 ? (
                      <span className="text-orange-300">3</span>
                    ) : (
                      row.rank
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-medium text-white">{row.name}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-emerald-300">
                    {row.exactHits}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums text-white">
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
