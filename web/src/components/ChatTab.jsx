import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../api/client.js";

const MAX_LEN = 300;

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function ChatTab({ matchId = "demo", token, user, liveMessages, isOnline, onOpenAuth }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const bottomRef = useRef(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/chat`);
      setHistory(Array.isArray(data.messages) ? data.messages : []);
    } catch (err) {
      setLoadError(err.message || "Failed to load chat");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const messages = useMemo(() => {
    const byId = new Map();
    for (const m of history) byId.set(m.id, m);
    for (const m of liveMessages) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => a.id - b.id);
  }, [history, liveMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages.length]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setSendError("");
    setSending(true);
    try {
      const res = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
        method: "POST",
        token,
        body: { text: trimmed }
      });
      if (res?.message) {
        setHistory((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
      }
      setText("");
    } catch (err) {
      setSendError(err.message || "Could not send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Live Fan Chat
        </h2>
        <span className="text-[11px] text-slate-500">5 msgs / 10s · Moderated</span>
      </div>

      {/* Intentionally NOT aria-live so incoming chat never interrupts score announcements. */}
      <div className="h-80 overflow-y-auto px-3 py-3 space-y-2.5 sm:h-96">
        {loading ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-10 animate-pulse rounded-lg bg-slate-800/70" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-800/70" />
          </div>
        ) : loadError ? (
          <div className="p-4 text-center">
            <p className="text-xs text-rose-300">{loadError}</p>
            <button
              type="button"
              onClick={loadHistory}
              className="mt-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <p className="py-12 text-center text-xs text-slate-400">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-emerald-300">{m.userName}</span>
                <span className="tabular-nums text-slate-500">{formatTime(m.createdAt)}</span>
              </div>
              {/* Rendered strictly as text — never HTML */}
              <p className="mt-0.5 break-words text-sm text-slate-100">{m.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-800 bg-slate-950/60 p-3">
        {!user || !token ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Sign in to join the live chat.</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor="chat-input" className="sr-only">
              Chat message
            </label>
            <div className="flex gap-2">
              <input
                id="chat-input"
                type="text"
                maxLength={MAX_LEN}
                value={text}
                disabled={sending || !isOnline}
                onChange={(e) => setText(e.target.value)}
                placeholder={isOnline ? "Say something about the match..." : "Offline"}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !isOnline || !text.trim()}
                className="shrink-0 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-rose-300" role={sendError ? "alert" : undefined}>
                {sendError}
              </span>
              <span className="ml-auto tabular-nums text-slate-500">
                {text.length}/{MAX_LEN}
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
