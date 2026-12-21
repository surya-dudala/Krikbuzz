import { useEffect, useState } from "react";

export default function App() {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Bad status"))))
      .then((data) => setStatus(data.status === "ok" ? "ok" : "error"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-6 text-center">
        <h1 className="text-2xl font-bold text-emerald-400">Krikbuzz Live</h1>
        <p className="mt-2 text-sm text-slate-400">Real-time cricket match centre</p>
        <p className="mt-4 text-sm" aria-live="polite">
          API status:{" "}
          <span
            className={
              status === "ok"
                ? "font-semibold text-emerald-400"
                : status === "error"
                  ? "font-semibold text-rose-400"
                  : "text-slate-300"
            }
          >
            {status}
          </span>
        </p>
      </div>
    </main>
  );
}
