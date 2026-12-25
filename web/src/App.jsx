import { useState } from "react";
import AskTab from "./components/AskTab.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ChatTab from "./components/ChatTab.jsx";
import LeaderboardTab from "./components/LeaderboardTab.jsx";
import LiveTab from "./components/LiveTab.jsx";
import PredictTab from "./components/PredictTab.jsx";
import ScorecardTab from "./components/ScorecardTab.jsx";
import ScoreHeader from "./components/ScoreHeader.jsx";
import ThisOverCard from "./components/ThisOverCard.jsx";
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
    <div className="min-h-screen text-slate-100 overflow-x-hidden">
      {/* Header and tab bar live in normal flow together so the score header can never overlap tab labels */}
      <div className="border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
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
            className="border-t border-rose-500/40 bg-rose-950/80 px-3 py-2 text-center text-xs font-medium text-rose-100"
          >
            You are offline. Showing the last received score until connection returns.
          </div>
        )}
        {status === "reconnecting" && (
          <div
            role="status"
            className="border-t border-amber-500/40 bg-amber-950/70 px-3 py-2 text-center text-xs font-medium text-amber-100"
          >
            Connection interrupted — reconnecting and catching up missed balls...
          </div>
        )}

        <nav
          aria-label="Match sections"
          className="relative z-10 border-t border-slate-800/80 bg-slate-950"
        >
          <div
            role="tablist"
            className="mx-auto flex max-w-7xl flex-nowrap items-stretch gap-1 overflow-x-auto px-2 sm:px-5 lg:px-6 kb-no-scrollbar"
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
                  className={`min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold leading-normal tracking-wide transition-colors sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 ${
                    active
                      ? "border-emerald-400 text-emerald-300"
                      : "border-transparent text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Responsive layout: 1 column on mobile, 2 broadcast columns on desktop */}
      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-5 lg:px-6 lg:py-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-5">
          {/* Primary column */}
          <div className="min-w-0">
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
              <AskTab
                matchId="demo"
                token={token}
                user={user}
                isOnline={isOnline}
                onOpenAuth={() => setAuthOpen(true)}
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
          </div>

          {/* Desktop broadcast sidebar (hidden on mobile to keep single-column focus) */}
          <aside
            aria-label="Live match sidebar"
            className="hidden lg:sticky lg:top-4 lg:flex lg:flex-col lg:gap-4"
          >
            <ThisOverCard balls={balls} />
            {activeTab !== "leaderboard" && (
              <LeaderboardTab
                leaderboard={leaderboard}
                loading={loading}
                error={error}
                onRetry={retry}
                compact
              />
            )}
          </aside>
        </div>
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
