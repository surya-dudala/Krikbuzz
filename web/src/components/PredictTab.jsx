import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

const BUCKETS = [
  { id: "0-5", label: "0–5", sub: "runs", hint: "Quiet over", accent: "hover:border-sky-400 hover:bg-sky-500/10" },
  { id: "6-10", label: "6–10", sub: "runs", hint: "Steady over", accent: "hover:border-emerald-400 hover:bg-emerald-500/10" },
  { id: "11+", label: "11+", sub: "runs", hint: "Big over", accent: "hover:border-amber-400 hover:bg-amber-500/10" }
];

function StatusBadge({ prediction }) {
  if (prediction.status === "void") {
    return (
      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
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
          : "border-rose-500/40 bg-rose-500/10 text-rose-300";
    return (
      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${cls}`}>
        +{prediction.points} pts
      </span>
    );
  }
  return (
    <span className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
      Pending
    </span>
  );
}

export default function PredictTab({ matchId = "demo", token, user, lastBallSeq, onOpenAuth }) {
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
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/80 p-7 text-center shadow-lg shadow-black/25">
        <h2 className="text-base font-extrabold text-white">Predict Over Runs</h2>
        <p className="mt-1.5 text-xs text-slate-400">
          Pick the run bucket for upcoming overs. Exact hit <strong className="text-emerald-400">10 pts</strong> · Neighbour <strong className="text-amber-300">3 pts</strong>.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-4 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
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
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/85 p-4 shadow-lg shadow-black/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-white">Predict Next Open Over</h2>
            <p className="text-xs text-slate-400">
              Cycle {data?.cycle ?? "—"} · Exact 10 pts · Neighbour 3 pts · Miss 0 pts
            </p>
          </div>
          {next ? (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
              Open: Inn {next.innings}, Ov {next.over}
            </span>
          ) : (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-200">
              Waiting for next cycle
            </span>
          )}
        </div>

        {next && (
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <div>
              <label htmlFor="pred-innings" className="block text-[11px] font-semibold text-slate-400">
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
                className="mt-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
              >
                {next.innings === 1 && <option value={1}>Innings 1</option>}
                <option value={2}>Innings 2</option>
              </select>
            </div>
            <div>
              <label htmlFor="pred-over" className="block text-[11px] font-semibold text-slate-400">
                Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="mt-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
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
            const disabled = !next || submitting || Boolean(existingPick);
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => submitPick(b.id)}
                className={`rounded-2xl border px-2 py-4 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed ${
                  isPicked
                    ? "border-emerald-400 bg-emerald-500/20 text-white shadow-md shadow-emerald-500/20"
                    : disabled
                      ? "border-slate-800 bg-slate-950/60 text-slate-500"
                      : `border-slate-700 bg-slate-950 text-white ${b.accent}`
                }`}
              >
                <div className="text-lg font-black tabular-nums leading-none">
                  {b.label}
                </div>
                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {isPicked ? "Locked in" : b.hint}
                </div>
              </button>
            );
          })}
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
                : "border-rose-500/40 bg-rose-950/40 text-rose-200"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-black/25">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Your Predictions
          </h3>
          {loading && <span className="text-[11px] text-slate-500">Syncing...</span>}
        </div>
        {!data || data.predictions.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-400">
            No predictions yet. Tap a bucket above to make your first pick.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800/70">
            {data.predictions.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3.5 py-3 text-xs">
                <div>
                  <span className="font-bold text-white">
                    Inn {p.innings}, Over {p.over}
                  </span>
                  <span className="ml-2 text-slate-500">Cycle {p.cycle}</span>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Pick <strong className="text-slate-200">{p.bucket}</strong>
                    {p.actualRuns !== null && (
                      <span className="ml-2">
                        · Actual <strong className="text-white tabular-nums">{p.actualRuns} runs</strong>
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
