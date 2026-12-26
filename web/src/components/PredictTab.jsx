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
      <span className="rounded-md border border-kb-border bg-kb-raised px-2 py-0.5 text-[11px] font-medium text-kb-secondary">
        Void
      </span>
    );
  }
  if (prediction.status === "scored") {
    const cls =
      prediction.points === 10
        ? "border-kb-accent/40 bg-kb-accent-surface text-kb-accent"
        : prediction.points === 3
          ? "border-kb-gold/40 bg-kb-gold-surface text-kb-gold"
          : "border-kb-border bg-kb-raised text-kb-secondary";
    return (
      <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums ${cls}`}>
        +{prediction.points} pts
      </span>
    );
  }
  return (
    <span className="rounded-md border border-kb-teal/40 bg-kb-teal-surface px-2 py-0.5 text-[11px] font-semibold text-kb-teal">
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
      <div className="rounded-xl border border-kb-border bg-kb-surface p-8 text-center">
        <h2 className="text-base font-bold text-kb-text">Over Predictions</h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-kb-secondary">
          Forecast the run bucket before an over begins. Exact hit{" "}
          <strong className="text-kb-accent">10 pts</strong> · Neighbour{" "}
          <strong className="text-kb-gold">3 pts</strong> · Miss 0 pts.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 rounded-lg bg-kb-accent px-5 py-2 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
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
      <section className="rounded-xl border border-kb-border bg-kb-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-bold text-kb-text">Predict Over Runs</h2>
            <p className="mt-0.5 text-xs text-kb-secondary">
              Cycle {data?.cycle ?? "—"} · Exact <span className="text-kb-accent font-semibold">10</span> · Neighbour <span className="text-kb-gold font-semibold">3</span> · Miss 0
            </p>
          </div>
          {existingPick ? (
            <span className="rounded-full border border-kb-accent/40 bg-kb-accent-surface px-3 py-0.5 text-[11px] font-semibold text-kb-accent">
              Locked · {existingPick.bucket}
            </span>
          ) : next ? (
            <span className="rounded-full border border-kb-teal/40 bg-kb-teal-surface px-3 py-0.5 text-[11px] font-semibold tabular-nums text-kb-teal">
              {ballsUntilLock !== null
                ? `Locks in ${ballsUntilLock} ball${ballsUntilLock === 1 ? "" : "s"}`
                : `Open: Inn ${next.innings}, Ov ${next.over}`}
            </span>
          ) : (
            <span className="rounded-full border border-kb-border bg-kb-raised px-3 py-0.5 text-[11px] font-semibold text-kb-secondary">
              Locked until next cycle
            </span>
          )}
        </div>

        {next && (
          <div className="mt-4 flex flex-wrap gap-3">
            <div>
              <label htmlFor="pred-innings" className="block text-[11px] font-semibold uppercase tracking-wider text-kb-secondary">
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
                className="mt-1 rounded-lg border border-kb-border bg-kb-bg px-3 py-1.5 text-xs font-medium text-kb-text focus:border-kb-accent focus:outline-none focus:ring-1 focus:ring-kb-accent"
              >
                {next.innings === 1 && <option value={1}>Innings 1</option>}
                <option value={2}>Innings 2</option>
              </select>
            </div>
            <div>
              <label htmlFor="pred-over" className="block text-[11px] font-semibold uppercase tracking-wider text-kb-secondary">
                Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="mt-1 rounded-lg border border-kb-border bg-kb-bg px-3 py-1.5 text-xs font-medium text-kb-text focus:border-kb-accent focus:outline-none focus:ring-1 focus:ring-kb-accent"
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

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {BUCKETS.map((b) => {
            const isPicked = existingPick?.bucket === b.id;
            const disabled = isLocked || submitting;
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => submitPick(b.id)}
                className={`rounded-xl border px-2 py-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent disabled:cursor-not-allowed ${
                  isPicked
                    ? "border-kb-accent bg-kb-accent text-kb-on-accent"
                    : disabled
                      ? "border-kb-border bg-kb-raised/60 text-kb-secondary"
                      : "border-kb-border-strong bg-kb-bg text-kb-text hover:border-kb-accent hover:bg-kb-accent-surface"
                }`}
              >
                <div className="text-xl font-extrabold leading-none tabular-nums">
                  {b.label}
                </div>
                <div
                  className={`mt-1.5 text-[10px] font-semibold uppercase tracking-wider ${
                    isPicked ? "text-kb-on-accent" : "text-kb-secondary"
                  }`}
                >
                  {isPicked ? "Your pick" : b.hint}
                </div>
              </button>
            );
          })}
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-3.5 rounded-lg border px-3 py-2 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-kb-accent/40 bg-kb-accent-surface text-kb-accent"
                : "border-kb-danger/40 bg-kb-danger-surface text-kb-danger"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3.5 rounded-lg border border-kb-danger/40 bg-kb-danger-surface px-3 py-2 text-xs font-medium text-kb-danger">
            {error}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-kb-border bg-kb-surface">
        <div className="flex items-center justify-between border-b border-kb-border px-4 py-3">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
            Your Predictions
          </h3>
          {loading && <span className="text-[11px] text-kb-secondary">Syncing...</span>}
        </div>
        {!data || data.predictions.length === 0 ? (
          <p className="p-8 text-center text-xs text-kb-secondary">
            No predictions yet. Choose a run bucket above to submit your first pick.
          </p>
        ) : (
          <ul className="divide-y divide-kb-border">
            {data.predictions.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-4 py-3 text-xs hover:bg-kb-raised/30 transition-colors">
                <div>
                  <span className="font-semibold text-kb-text">
                    Inn {p.innings}, Over {p.over}
                  </span>
                  <span className="ml-2 text-kb-secondary">Cycle {p.cycle}</span>
                  <div className="mt-0.5 text-[11px] text-kb-secondary">
                    Pick <strong className="text-kb-text">{p.bucket}</strong>
                    {p.actualRuns !== null && (
                      <span className="ml-2">
                        · Actual <strong className="tabular-nums text-kb-text">{p.actualRuns}</strong>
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
