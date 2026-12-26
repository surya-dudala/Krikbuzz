export default function LeaderboardTab({ leaderboard, loading, error, onRetry, compact = false }) {
  if (loading && leaderboard.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <div className="h-12 animate-pulse rounded-lg bg-kb-raised" />
        <div className="h-12 animate-pulse rounded-lg bg-kb-raised" />
      </div>
    );
  }

  if (error && leaderboard.length === 0) {
    return (
      <div className="rounded-lg border border-kb-danger-border bg-kb-danger-surface p-5 text-center">
        <p className="text-sm text-kb-danger-text">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded border border-kb-accent-border bg-kb-accent px-4 py-1.5 text-xs font-semibold text-kb-on-accent hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
        >
          Retry
        </button>
      </div>
    );
  }

  const rows = compact ? leaderboard.slice(0, 5) : leaderboard;

  return (
    <section className="overflow-hidden rounded-lg border border-kb-border bg-kb-surface">
      <div className="flex items-center justify-between border-b border-kb-border px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-kb-text">
          {compact ? "Leaderboard" : "Prediction Leaderboard"}
        </h2>
        <span className="text-[11px] text-kb-muted">All cycles</span>
      </div>

      {rows.length === 0 ? (
        <p className="p-6 text-center text-xs text-kb-secondary">
          No scored predictions yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-kb-border bg-kb-input text-[10px] uppercase tracking-wider text-kb-muted">
              <tr>
                <th className="w-12 px-3.5 py-2 font-semibold">#</th>
                <th className="px-2 py-2 font-semibold">Fan</th>
                <th className="px-2 py-2 text-right font-semibold">Exact</th>
                <th className="px-3.5 py-2 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kb-border">
              {rows.map((row) => (
                <tr key={row.userId} className={row.rank === 1 ? "bg-kb-accent-surface" : ""}>
                  <td
                    className={`px-3.5 py-2.5 font-bold tabular-nums ${
                      row.rank <= 3 ? "text-kb-accent-text" : "text-kb-secondary"
                    }`}
                  >
                    {row.rank}
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-kb-text">{row.name}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-kb-secondary">
                    {row.exactHits}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-kb-text">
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
