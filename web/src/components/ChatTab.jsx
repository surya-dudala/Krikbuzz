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
    <div className="flex flex-col overflow-hidden rounded-xl border border-kb-border bg-kb-surface">
      <div className="flex items-center justify-between border-b border-kb-border px-4 py-3">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-kb-text">
          Fan Chat
        </h2>
        <span className="text-[11px] text-kb-secondary">5 msgs / 10s · Moderated</span>
      </div>

      {/* Intentionally NOT aria-live so chat never interrupts score announcements. */}
      <div className="h-80 space-y-2.5 overflow-y-auto px-3.5 py-3.5 sm:h-96">
        {loading ? (
          <div className="space-y-2.5" aria-busy="true">
            <div className="h-12 w-3/4 animate-pulse rounded-xl bg-kb-raised" />
            <div className="ml-auto h-12 w-2/3 animate-pulse rounded-xl bg-kb-raised" />
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-kb-danger/40 bg-kb-danger-surface p-5 text-center">
            <p className="text-xs font-medium text-kb-danger">{loadError}</p>
            <button
              type="button"
              onClick={loadHistory}
              className="mt-3 rounded-lg border border-kb-border-strong bg-kb-surface px-3.5 py-1.5 text-xs font-medium text-kb-text transition-colors hover:bg-kb-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
            >
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <p className="py-14 text-center text-xs text-kb-secondary">
            No messages yet. Join the match conversation below.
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
                  className={`max-w-[82%] rounded-xl border px-3.5 py-2.5 ${
                    isMine
                      ? "border-kb-accent/40 bg-kb-accent-surface"
                      : "border-kb-border bg-kb-raised/65"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className={`font-semibold ${isMine ? "text-kb-accent" : "text-kb-teal"}`}>
                      {isMine ? "You" : m.userName}
                    </span>
                    <span className="tabular-nums text-kb-secondary">{formatTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-1 break-words text-sm leading-snug text-kb-text">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-kb-border bg-kb-bg/70 p-3.5">
        {!user || !token ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-kb-secondary">
            <span>Sign in to participate in the live fan chat.</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-kb-accent px-3.5 py-1.5 font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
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
                className="min-w-0 flex-1 rounded-lg border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text placeholder-kb-secondary focus:border-kb-accent focus:outline-none focus:ring-1 focus:ring-kb-accent disabled:cursor-not-allowed disabled:bg-kb-raised disabled:text-kb-secondary"
              />
              <button
                type="submit"
                disabled={sending || !isOnline || !text.trim()}
                className="shrink-0 rounded-lg bg-kb-accent px-4 py-2 text-xs font-semibold text-kb-on-accent transition-colors hover:bg-kb-accent-hover disabled:cursor-not-allowed disabled:bg-kb-raised disabled:text-kb-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-teal"
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-kb-danger" role={sendError ? "alert" : undefined}>
                {sendError}
              </span>
              <span className="ml-auto tabular-nums text-kb-secondary">
                {text.length}/{MAX_LEN}
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
