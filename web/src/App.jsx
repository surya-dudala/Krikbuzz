import { useState } from "react";
import AuthModal from "./components/AuthModal.jsx";
import ChatTab from "./components/ChatTab.jsx";
import LeaderboardTab from "./components/LeaderboardTab.jsx";
import LiveTab from "./components/LiveTab.jsx";
import PlaceholderTab from "./components/PlaceholderTab.jsx";
import PredictTab from "./components/PredictTab.jsx";
import ScorecardTab from "./components/ScorecardTab.jsx";
import ScoreHeader from "./components/ScoreHeader.jsx";
import { useAuth } from "./hooks/useAuth.js";
import { useLiveMatch } from "./hooks/useLiveMatch.js";

const TABS = [
  { id: "live", label: "Live" },
  { id: "scorecard", label: "Scorecard" },
  { id: "predict", label: "Predict" },
  { id: "chat", label: "Chat" },
  { id: "ask", label: "Ask" },
  { id: "leaderboard", label: "Leaderboard" }
];

export default function App() {
  const [activeTab, setActiveTab] = useState("live");
  const [authOpen, setAuthOpen] = useState(false);

  const { user, token, login, signup, logout } = useAuth();
  const { match, scorecard, balls, leaderboard, chatMessages, status, loading, error, isOnline, retry } =
    useLiveMatch("demo");
  const lastBallSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <ScoreHeader
        match={match}
        scorecard={scorecard}
        status={status}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={logout}
      />

      {status === "offline" && (
        <div
          role="status"
          className="border-b border-rose-500/40 bg-rose-950/70 px-3 py-2 text-center text-xs font-medium text-rose-100"
        >
          You are offline. Showing the last received score until connection returns.
        </div>
      )}
      {status === "reconnecting" && (
        <div
          role="status"
          className="border-b border-amber-500/40 bg-amber-950/60 px-3 py-2 text-center text-xs font-medium text-amber-100"
        >
          Connection interrupted — reconnecting and catching up missed balls...
        </div>
      )}

      <nav
        aria-label="Match sections"
        className="border-b border-slate-800 bg-slate-950"
      >
        <div
          role="tablist"
          className="mx-auto flex max-w-5xl overflow-x-auto px-2 sm:px-5"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 ${
                  active
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-3 py-4 sm:px-5 sm:py-5">
        {activeTab === "live" && (
          <LiveTab
            scorecard={scorecard}
            balls={balls}
            loading={loading}
            error={error}
            onRetry={retry}
          />
        )}

        {activeTab === "scorecard" && (
          <ScorecardTab
            scorecard={scorecard}
            loading={loading}
            error={error}
            onRetry={retry}
          />
        )}

        {activeTab === "predict" && (
          <PredictTab
            matchId="demo"
            token={token}
            user={user}
            lastBallSeq={lastBallSeq}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {activeTab === "chat" && (
          <ChatTab
            matchId="demo"
            token={token}
            user={user}
            liveMessages={chatMessages}
            isOnline={isOnline}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {activeTab === "ask" && (
          <PlaceholderTab
            phase="Coming in Phase 7"
            title="Ask the Match"
            description="Ask questions about live scores, top scorers, wickets, and run rates."
          />
        )}

        {activeTab === "leaderboard" && (
          <LeaderboardTab
            leaderboard={leaderboard}
            loading={loading}
            error={error}
            onRetry={retry}
          />
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={login}
        onSignup={signup}
      />
    </div>
  );
}
