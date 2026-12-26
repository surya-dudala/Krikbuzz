export default function LeaderboardTab({ leaderboard, loading, error, onRetry, compact = false }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2.5" aria-busy="true">
        <div className="h-14 animate-pulse rounded-xl border border-kb-border bg-kb-surface" />
        <div className="h-14 animate-pulse rounded-xl border border-kb-border bg-kb-surface" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-xl border border-kb-danger/40 bg-kb-danger-surface p-6 text-center">
        <p className="text-sm font-medium text-kb-danger">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-kb-accent px-4 py-1.5 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
        >
          Retry
        </button>
      </div>
    );
  }

  const rows = compact ? leaderboard.slice(0, 5) : leaderboard;

  return (
    <section className="overflow-hidden rounded-xl border border-kb-border bg-kb-surface">
      <div className="flex items-center justify-between border-b border-kb-border px-4 py-3">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
          {compact ? "Leaderboard" : "Prediction Leaderboard"}
        </h2>
        <span className="text-[11px] text-kb-secondary">All cycles</span>
      </div>

      {rows.length === 0 ? (
        <p className="p-8 text-center text-xs text-kb-secondary">
          No scored predictions yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-kb-border bg-kb-bg/60 text-[10px] uppercase tracking-widest text-kb-secondary">
              <tr>
                <th className="w-12 px-4 py-2.5 font-semibold">#</th>
                <th className="px-2 py-2.5 font-semibold">Fan</th>
                <th className="px-2 py-2.5 text-right font-semibold">Exact</th>
                <th className="px-4 py-2.5 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kb-border">
              {rows.map((row) => (
                <tr
                  key={row.userId}
                  className={
                    row.rank === 1
                      ? "bg-kb-gold-surface/55"
                      : "hover:bg-kb-raised/30 transition-colors"
                  }
                >
                  <td
                    className={`px-4 py-2.5 font-bold tabular-nums ${
                      row.rank === 1
                        ? "text-kb-gold"
                        : row.rank <= 3
                          ? "text-kb-teal"
                          : "text-kb-secondary"
                    }`}
                  >
                    {row.rank}
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-kb-text">{row.name}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">
                    {row.exactHits}
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold tabular-nums text-kb-text">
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
