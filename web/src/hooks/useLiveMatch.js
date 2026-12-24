import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useOnline } from "./useOnline.js";

const INITIAL_FEED_WINDOW = 20;
const MAX_FEED_BALLS = 60;
const MAX_BACKOFF_MS = 15000;

function getWsUrl(matchId, since) {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
}

export function useLiveMatch(matchId = "demo") {
  const isOnline = useOnline();
  const [match, setMatch] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [status, setStatus] = useState("connecting"); // connecting | live | reconnecting | offline | error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const lastSeqRef = useRef(0);
  const seenSeqsRef = useRef(new Set());
  const scorecardTimerRef = useRef(null);
  const gapFillInFlightRef = useRef(false);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let ws = null;
    let reconnectTimer = null;
    let attempt = 0;

    // Reset state when switching matches or manually retrying.
    seenSeqsRef.current = new Set();
    lastSeqRef.current = 0;
    setBalls([]);
    setError(null);

    const refreshScorecard = async () => {
      try {
        const data = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}/scorecard`);
        if (cancelled) return;
        setMatch(data.match);
        setScorecard(data.scorecard);
        return data.match;
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load scorecard");
        }
        return null;
      }
    };

    const scheduleScorecardRefresh = () => {
      if (scorecardTimerRef.current) return;
      scorecardTimerRef.current = setTimeout(() => {
        scorecardTimerRef.current = null;
        refreshScorecard();
      }, 150);
    };

    const ingestBalls = (incoming) => {
      const fresh = [];
      for (const ball of incoming) {
        if (!ball || typeof ball.seq !== "number") continue;
        if (seenSeqsRef.current.has(ball.seq)) continue;
        seenSeqsRef.current.add(ball.seq);
        if (ball.seq > lastSeqRef.current) {
          lastSeqRef.current = ball.seq;
        }
        fresh.push(ball);
      }
      if (fresh.length === 0) return;

      setBalls((prev) => {
        const merged = [...prev, ...fresh].sort((a, b) => a.seq - b.seq);
        return merged.length > MAX_FEED_BALLS
          ? merged.slice(merged.length - MAX_FEED_BALLS)
          : merged;
      });
      scheduleScorecardRefresh();
    };

    const fillGap = async (sinceSeq) => {
      if (gapFillInFlightRef.current || cancelled) return;
      gapFillInFlightRef.current = true;
      try {
        const data = await apiRequest(
          `/api/matches/${encodeURIComponent(matchId)}/balls?since=${sinceSeq}`
        );
        if (!cancelled && Array.isArray(data.balls)) {
          ingestBalls(data.balls);
        }
      } catch {
        // Reconnect loop will catch up if REST gap fill fails.
      } finally {
        gapFillInFlightRef.current = false;
      }
    };

    const connectSocket = (sinceSeq) => {
      if (cancelled) return;
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }

      setStatus(attempt === 0 ? "connecting" : "reconnecting");
      ws = new WebSocket(getWsUrl(matchId, sinceSeq));

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        attempt = 0;
        setStatus("live");
        setError(null);
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (msg.type === "leaderboard" && Array.isArray(msg.leaderboard)) {
          setLeaderboard(msg.leaderboard);
          return;
        }
        if (msg.type === "chat" && typeof msg.id === "number") {
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            const next = [...prev, msg];
            return next.length > 100 ? next.slice(next.length - 100) : next;
          });
          return;
        }
        if (msg.type === "commentary" && typeof msg.seq === "number" && typeof msg.text === "string") {
          setBalls((prev) =>
            prev.map((b) =>
              b.seq === msg.seq ? { ...b, commentary: msg.text, commentarySource: "ai" } : b
            )
          );
          return;
        }
        if (msg.type !== "ball" || typeof msg.seq !== "number") return;

        // Detect gaps (e.g. dropped frame) and fill via REST before advancing.
        const prevSeq = lastSeqRef.current;
        if (prevSeq > 0 && msg.seq > prevSeq + 1) {
          fillGap(prevSeq);
        }
        ingestBalls([msg]);
      };

      ws.onclose = () => {
        if (cancelled) return;
        if (!navigator.onLine) {
          setStatus("offline");
          return;
        }
        setStatus("reconnecting");
        // Exponential backoff with random jitter so clients don't stampede on restart.
        const base = Math.min(MAX_BACKOFF_MS, 500 * Math.pow(2, attempt));
        const jitter = Math.floor(Math.random() * 400);
        attempt += 1;
        reconnectTimer = setTimeout(() => {
          connectSocket(lastSeqRef.current);
        }, base + jitter);
      };

      ws.onerror = () => {
        // onclose always follows and handles reconnection cleanly.
      };
    };

    const start = async () => {
      setLoading(true);
      const initialMatch = await refreshScorecard();
      apiRequest(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`)
        .then((data) => {
          if (!cancelled && Array.isArray(data.leaderboard)) {
            setLeaderboard(data.leaderboard);
          }
        })
        .catch(() => {});
      if (cancelled) return;
      setLoading(false);

      if (!initialMatch) {
        setStatus(navigator.onLine ? "error" : "offline");
        return;
      }

      // Fetch only the most recent ~20 balls instead of the full 6-hour replay history.
      const startSince = Math.max(0, initialMatch.currentSeq - INITIAL_FEED_WINDOW);
      lastSeqRef.current = startSince;
      connectSocket(startSince);
    };

    const handleOnline = () => {
      if (cancelled) return;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      attempt = 0;
      if (!ws || ws.readyState === WebSocket.CLOSED) {
        refreshScorecard();
        connectSocket(lastSeqRef.current);
      }
    };

    const handleOffline = () => {
      if (cancelled) return;
      setStatus("offline");
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    start();

    return () => {
      cancelled = true;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (scorecardTimerRef.current) {
        clearTimeout(scorecardTimerRef.current);
        scorecardTimerRef.current = null;
      }
      if (ws) ws.close();
    };
  }, [matchId, reloadKey]);

  return {
    match,
    scorecard,
    balls,
    leaderboard,
    chatMessages,
    status: isOnline ? status : "offline",
    loading,
    error,
    isOnline,
    retry
  };
}
