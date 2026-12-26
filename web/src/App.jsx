import { useState } from "react";
import AskTab from "./components/AskTab.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ChatTab from "./components/ChatTab.jsx";
import FloatingAskWidget from "./components/FloatingAskWidget.jsx";
import LeaderboardTab from "./components/LeaderboardTab.jsx";
import LiveTab from "./components/LiveTab.jsx";
import PredictTab from "./components/PredictTab.jsx";
import ScorecardTab from "./components/ScorecardTab.jsx";
import ScoreHeader from "./components/ScoreHeader.jsx";
import ThisOverCard from "./components/ThisOverCard.jsx";
import { useAskMatch } from "./hooks/useAskMatch.js";
import { useAuth } from "./hooks/useAuth.js";
import { useLiveMatch } from "./hooks/useLiveMatch.js";
import { useTheme } from "./hooks/useTheme.js";

function TabIcon({ id }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (id) {
    case "live":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          <path d="M6.3 17.7a8 8 0 0 1 0-11.4M17.7 6.3a8 8 0 0 1 0 11.4" strokeLinecap="round" />
        </svg>
      );
    case "scorecard":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 9h8M8 13h8M8 17h4" strokeLinecap="round" />
        </svg>
      );
    case "predict":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16H9l-4 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z" strokeLinejoin="round" />
        </svg>
      );
    case "ask":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M9.8 9.5a2.3 2.3 0 1 1 3.7 1.8c-.9.6-1.5 1-1.5 2M12 16.5h.01" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls} aria-hidden="true">
          <path d="M6 20v-7M12 20V5M18 20v-10" strokeLinecap="round" />
        </svg>
      );
  }
}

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
  const { theme, toggleTheme } = useTheme();
  const ask = useAskMatch("demo", token);
  const { match, scorecard, balls, leaderboard, chatMessages, status, loading, error, isOnline, retry } =
    useLiveMatch("demo");
  const lastBallSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;

  return (
    <div className="min-h-screen overflow-x-hidden bg-kb-bg text-kb-text">
      {/* Single sticky container holding ScoreHeader + tab bar together so they never overlap */}
      <div className="sticky top-0 z-20 border-b border-kb-border bg-kb-bg/95 backdrop-blur-sm">
        <ScoreHeader
          match={match}
          scorecard={scorecard}
          status={status}
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={logout}
        />

        {status === "offline" && (
          <div
            role="status"
            className="border-t border-kb-danger/40 bg-kb-danger-surface px-3 py-1.5 text-center text-xs font-medium text-kb-danger"
          >
            You are offline — showing the last received match state until connection returns.
          </div>
        )}
        {status === "reconnecting" && (
          <div
            role="status"
            className="border-t border-kb-gold/40 bg-kb-gold-surface px-3 py-1.5 text-center text-xs font-medium text-kb-gold"
          >
            Reconnecting to the live feed and catching up missed deliveries...
          </div>
        )}

        <nav
          aria-label="Match sections"
          className="border-t border-kb-border bg-kb-surface"
        >
          <div
            role="tablist"
            className="kb-no-scrollbar mx-auto flex max-w-7xl flex-nowrap items-stretch gap-0.5 overflow-x-auto px-2 sm:px-5 lg:px-6"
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
                  className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors sm:text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kb-accent ${active
                    ? "bg-kb-raised/60 text-kb-text"
                    : "text-kb-secondary hover:bg-kb-raised/40 hover:text-kb-text"
                    }`}
                >
                  <span className={active ? "text-kb-accent" : "text-kb-secondary"}>
                    <TabIcon id={tab.id} />
                  </span>
                  <span>{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-kb-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <main className="mx-auto max-w-7xl px-3 pt-4 pb-24 sm:px-5 lg:px-6 lg:pt-6 lg:pb-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-5">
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
                scorecard={scorecard}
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
                ask={ask}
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

          <aside
            aria-label="Live match sidebar"
            className="hidden lg:sticky lg:top-[224px] lg:flex lg:flex-col lg:gap-4"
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

      <FloatingAskWidget
        ask={ask}
        user={user}
        token={token}
        isOnline={isOnline}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={login}
        onSignup={signup}
      />
    </div>
  );
}
