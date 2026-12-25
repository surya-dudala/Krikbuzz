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

function TabIcon({ id }) {
  const cls = "h-4 w-4 shrink-0";
  switch (id) {
    case "live":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <path d="M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" strokeLinecap="round" />
        </svg>
      );
    case "scorecard":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
        </svg>
      );
    case "predict":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
        </svg>
      );
    case "ask":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cls} aria-hidden="true">
          <path d="M6 20v-7M12 20V4M18 20v-10" strokeLinecap="round" />
        </svg>
      );
  }
}

const TABS = [
  {
    id: "live",
    label: "Live",
    active: "border-emerald-300 bg-gradient-to-r from-emerald-500/30 to-teal-500/25 text-white shadow-sm shadow-emerald-500/25",
    idle: "border-transparent text-emerald-200/80 hover:bg-emerald-500/10 hover:text-emerald-100"
  },
  {
    id: "scorecard",
    label: "Scorecard",
    active: "border-sky-300 bg-gradient-to-r from-sky-500/30 to-blue-500/25 text-white shadow-sm shadow-sky-500/25",
    idle: "border-transparent text-sky-200/80 hover:bg-sky-500/10 hover:text-sky-100"
  },
  {
    id: "predict",
    label: "Predict",
    active: "border-amber-300 bg-gradient-to-r from-amber-500/30 to-orange-500/25 text-white shadow-sm shadow-amber-500/25",
    idle: "border-transparent text-amber-200/80 hover:bg-amber-500/10 hover:text-amber-100"
  },
  {
    id: "chat",
    label: "Chat",
    active: "border-pink-300 bg-gradient-to-r from-pink-500/30 to-rose-500/25 text-white shadow-sm shadow-pink-500/25",
    idle: "border-transparent text-pink-200/80 hover:bg-pink-500/10 hover:text-pink-100"
  },
  {
    id: "ask",
    label: "Ask",
    active: "border-purple-300 bg-gradient-to-r from-purple-500/35 to-violet-500/25 text-white shadow-sm shadow-purple-500/25",
    idle: "border-transparent text-purple-200/80 hover:bg-purple-500/10 hover:text-purple-100"
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    active: "border-yellow-300 bg-gradient-to-r from-yellow-500/30 to-amber-500/25 text-white shadow-sm shadow-yellow-500/25",
    idle: "border-transparent text-yellow-200/80 hover:bg-yellow-500/10 hover:text-yellow-100"
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState("live");
  const [authOpen, setAuthOpen] = useState(false);

  const { user, token, login, signup, logout } = useAuth();
  const { match, scorecard, balls, leaderboard, chatMessages, status, loading, error, isOnline, retry } =
    useLiveMatch("demo");
  const lastBallSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;

  return (
    <div className="min-h-screen overflow-x-hidden text-slate-100">
      <div className="border-b border-indigo-500/25 bg-slate-950/60 backdrop-blur-md">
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
            className="border-t border-rose-400/50 bg-rose-950/85 px-3 py-2 text-center text-xs font-semibold text-rose-100"
          >
            You are offline. Showing the last received score until connection returns.
          </div>
        )}
        {status === "reconnecting" && (
          <div
            role="status"
            className="border-t border-amber-400/50 bg-amber-950/80 px-3 py-2 text-center text-xs font-semibold text-amber-100"
          >
            Connection interrupted — reconnecting and catching up missed balls...
          </div>
        )}

        <nav
          aria-label="Match sections"
          className="relative z-10 border-t border-indigo-500/20 bg-slate-950/75"
        >
          <div
            role="tablist"
            className="kb-no-scrollbar mx-auto flex max-w-7xl flex-nowrap items-stretch gap-1.5 overflow-x-auto px-2 py-1.5 sm:px-5 lg:px-6"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-b-2 px-3.5 py-2 text-xs font-extrabold leading-normal tracking-wide transition-all sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isActive ? tab.active : tab.idle
                  }`}
                >
                  <TabIcon id={tab.id} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-5 lg:px-6 lg:py-6">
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
