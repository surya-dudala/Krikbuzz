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
    <div className="flex flex-col overflow-hidden rounded-lg border border-neutral-800 bg-[#11141a]">
      <div className="flex items-center justify-between border-b border-neutral-800 px-3.5 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Fan Chat
        </h2>
        <span className="text-[11px] text-neutral-500">5 msgs / 10s · Moderated</span>
      </div>

      {/* Intentionally NOT aria-live so chat never interrupts score announcements. */}
      <div className="h-80 space-y-2 overflow-y-auto px-3 py-3 sm:h-96">
        {loading ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-10 animate-pulse rounded bg-neutral-900" />
            <div className="h-10 animate-pulse rounded bg-neutral-900" />
          </div>
        ) : loadError ? (
          <div className="p-4 text-center">
            <p className="text-xs text-red-300">{loadError}</p>
            <button
              type="button"
              onClick={loadHistory}
              className="mt-2 rounded border border-neutral-700 bg-neutral-900 px-3 py-1 text-xs font-medium text-white hover:border-neutral-500"
            >
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <p className="py-12 text-center text-xs text-neutral-500">
            No messages yet. Start the conversation.
          </p>
        ) : (
          messages.map((m) => {
            const isMine = user && m.userId === user.id;
            return (
              <div
                key={m.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-lg border px-3 py-2 ${
                    isMine
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-neutral-800 bg-[#0a0c10]"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className={`font-semibold ${isMine ? "text-emerald-400" : "text-neutral-300"}`}>
                      {isMine ? "You" : m.userName}
                    </span>
                    <span className="tabular-nums text-neutral-500">{formatTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 break-words text-sm leading-snug text-neutral-100">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-neutral-800 bg-[#0d1016] p-3">
        {!user || !token ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
            <span>Sign in to join the live chat.</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded bg-emerald-500 px-3 py-1.5 font-semibold text-neutral-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-1.5">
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
                placeholder={isOnline ? "Write a message..." : "Offline"}
                className="min-w-0 flex-1 rounded border border-neutral-700 bg-[#0a0c10] px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !isOnline || !text.trim()}
                className="shrink-0 rounded bg-emerald-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-emerald-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-red-300" role={sendError ? "alert" : undefined}>
                {sendError}
              </span>
              <span className="ml-auto tabular-nums text-neutral-500">
                {text.length}/{MAX_LEN}
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
