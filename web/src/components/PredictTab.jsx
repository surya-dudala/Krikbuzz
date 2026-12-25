import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

const BUCKETS = [
  { id: "0-5", label: "0–5", hint: "Quiet over" },
  { id: "6-10", label: "6–10", hint: "Steady over" },
  { id: "11+", label: "11+", hint: "Big over" }
];

function StatusBadge({ prediction }) {
  if (prediction.status === "void") {
    return (
      <span className="rounded border border-neutral-700 bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-400">
        Void
      </span>
    );
  }
  if (prediction.status === "scored") {
    const cls =
      prediction.points === 10
        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
        : prediction.points === 3
          ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
          : "border-neutral-700 bg-neutral-900 text-neutral-400";
    return (
      <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${cls}`}>
        +{prediction.points} pts
      </span>
    );
  }
  return (
    <span className="rounded border border-neutral-700 bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-300">
      Pending
    </span>
  );
}

export default function PredictTab({
  matchId = "demo",
  token,
  user,
  scorecard,
  lastBallSeq,
  onOpenAuth
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedInnings, setSelectedInnings] = useState(null);
  const [selectedOver, setSelectedOver] = useState(null);

  const loadPredictions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions/me`, {
        token
      });
      setData(res);
      if (res.nextOpenOver) {
        setSelectedInnings((prev) => prev ?? res.nextOpenOver.innings);
        setSelectedOver((prev) => prev ?? res.nextOpenOver.over);
      }
    } catch (err) {
      setError(err.message || "Failed to load predictions");
    } finally {
      setLoading(false);
    }
  }, [matchId, token]);

  useEffect(() => {
    if (token) {
      loadPredictions();
    } else {
      setData(null);
    }
  }, [token, loadPredictions, lastBallSeq]);

  useEffect(() => {
    const next = data?.nextOpenOver;
    if (!next) return;
    if (
      selectedInnings === null ||
      selectedOver === null ||
      selectedInnings < next.innings ||
      (selectedInnings === next.innings && selectedOver < next.over)
    ) {
      setSelectedInnings(next.innings);
      setSelectedOver(next.over);
    }
  }, [data?.nextOpenOver, selectedInnings, selectedOver]);

  if (!user || !token) {
    return (
      <div className="rounded-lg border border-neutral-800 bg-[#11141a] p-6 text-center">
        <h2 className="text-sm font-semibold text-white">Predict Over Runs</h2>
        <p className="mt-1.5 text-xs text-neutral-400">
          Pick the run bucket before an over starts. Exact hit{" "}
          <strong className="text-emerald-400">10 pts</strong> · Neighbour{" "}
          <strong className="text-white">3 pts</strong> · Miss 0 pts.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded bg-emerald-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          Sign in to predict
        </button>
      </div>
    );
  }

  const next = data?.nextOpenOver;
  const targetInnings = selectedInnings ?? next?.innings ?? 1;
  const targetOver = selectedOver ?? next?.over ?? 1;
  const existingPick = data?.predictions?.find(
    (p) => p.cycle === data.cycle && p.innings === targetInnings && p.over === targetOver
  );

  // Legal balls remaining until the selected over's first delivery locks it.
  const currentInn = scorecard ? scorecard.innings[scorecard.currentInnings] : null;
  let ballsUntilLock = null;
  if (currentInn && next && targetInnings === scorecard.currentInnings) {
    const targetStartLegalBalls = (targetOver - 1) * 6;
    ballsUntilLock = Math.max(0, targetStartLegalBalls - currentInn.legalBalls);
  }

  const isLocked = !next || Boolean(existingPick);

  async function submitPick(bucket) {
    setFeedback(null);
    setSubmitting(true);
    try {
      await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
        method: "POST",
        token,
        body: { innings: targetInnings, over: targetOver, bucket }
      });
      setFeedback({
        type: "ok",
        text: `Locked in "${bucket}" for Innings ${targetInnings}, Over ${targetOver}.`
      });
      await loadPredictions();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err.message || "Could not submit prediction"
      });
      await loadPredictions();
    } finally {
      setSubmitting(false);
    }
  }

  const openOvers = [];
  if (next && targetInnings === next.innings) {
    for (let o = next.over; o <= 20; o += 1) openOvers.push(o);
  } else {
    for (let o = 1; o <= 20; o += 1) openOvers.push(o);
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-neutral-800 bg-[#11141a] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Predict Over Runs</h2>
            <p className="mt-0.5 text-xs text-neutral-400">
              Cycle {data?.cycle ?? "—"} · Exact 10 · Neighbour 3 · Miss 0
            </p>
          </div>
          {existingPick ? (
            <span className="rounded border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Locked · {existingPick.bucket}
            </span>
          ) : next ? (
            <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-emerald-300">
              {ballsUntilLock !== null
                ? `Locks in ${ballsUntilLock} ball${ballsUntilLock === 1 ? "" : "s"}`
                : `Open: Inn ${next.innings}, Ov ${next.over}`}
            </span>
          ) : (
            <span className="rounded border border-neutral-700 bg-neutral-900 px-2.5 py-0.5 text-[11px] font-medium text-neutral-400">
              Locked until next cycle
            </span>
          )}
        </div>

        {next && (
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <div>
              <label htmlFor="pred-innings" className="block text-[11px] font-medium text-neutral-400">
                Innings
              </label>
              <select
                id="pred-innings"
                value={targetInnings}
                onChange={(e) => {
                  const innVal = Number(e.target.value);
                  setSelectedInnings(innVal);
                  setSelectedOver(innVal === next.innings ? next.over : 1);
                }}
                className="mt-1 rounded border border-neutral-700 bg-[#0a0c10] px-2.5 py-1.5 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {next.innings === 1 && <option value={1}>Innings 1</option>}
                <option value={2}>Innings 2</option>
              </select>
            </div>
            <div>
              <label htmlFor="pred-over" className="block text-[11px] font-medium text-neutral-400">
                Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="mt-1 rounded border border-neutral-700 bg-[#0a0c10] px-2.5 py-1.5 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {openOvers.map((o) => (
                  <option key={o} value={o}>
                    Over {o}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {BUCKETS.map((b) => {
            const isPicked = existingPick?.bucket === b.id;
            const disabled = isLocked || submitting;
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => submitPick(b.id)}
                className={`rounded-lg border px-2 py-3.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed ${
                  isPicked
                    ? "border-emerald-500 bg-emerald-500/15 text-white"
                    : disabled
                      ? "border-neutral-800 bg-[#0a0c10] text-neutral-600"
                      : "border-neutral-700 bg-[#0a0c10] text-white hover:border-emerald-500 hover:bg-emerald-500/10"
                }`}
              >
                <div className="text-lg font-bold leading-none tabular-nums">
                  {b.label}
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-wider text-neutral-400">
                  {isPicked ? "Your pick" : b.hint}
                </div>
              </button>
            );
          })}
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-3 rounded border px-3 py-2 text-xs ${
              feedback.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/25 text-emerald-200"
                : "border-red-500/40 bg-red-950/25 text-red-200"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded border border-red-500/40 bg-red-950/25 px-3 py-2 text-xs text-red-200">
            {error}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-neutral-800 bg-[#11141a]">
        <div className="flex items-center justify-between border-b border-neutral-800 px-3.5 py-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Your Predictions
          </h3>
          {loading && <span className="text-[11px] text-neutral-500">Syncing...</span>}
        </div>
        {!data || data.predictions.length === 0 ? (
          <p className="p-6 text-center text-xs text-neutral-400">
            No predictions yet. Select a bucket above to make your first pick.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-800/80">
            {data.predictions.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-medium text-white">
                    Inn {p.innings}, Over {p.over}
                  </span>
                  <span className="ml-2 text-neutral-500">Cycle {p.cycle}</span>
                  <div className="mt-0.5 text-[11px] text-neutral-400">
                    Pick <strong className="text-neutral-200">{p.bucket}</strong>
                    {p.actualRuns !== null && (
                      <span className="ml-2">
                        · Actual <strong className="tabular-nums text-white">{p.actualRuns}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge prediction={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
