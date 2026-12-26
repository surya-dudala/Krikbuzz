import { useEffect, useRef, useState } from "react";
import AskTab from "./AskTab.jsx";

function RobotIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M12 4v3" />
      <circle cx="12" cy="3.5" r="1" fill="currentColor" stroke="none" />
      <rect x="4" y="7" width="16" height="12" rx="4" />
      <circle cx="9.2" cy="12.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="12.5" r="1.25" fill="currentColor" stroke="none" />
      <path d="M9.5 16h5" />
      <path d="M2 12.5h2M20 12.5h2" />
    </svg>
  );
}

export default function FloatingAskWidget({ ask, user, token, isOnline, onOpenAuth }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const inputRef = useRef(null);
  const signInRef = useRef(null);
  const closeRef = useRef(null);

  function closePanel() {
    setOpen(false);
    // Return focus to the floating trigger button after closing.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  // Move focus into the dialog whenever it opens.
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      if (user && token && inputRef.current && !inputRef.current.disabled) {
        inputRef.current.focus();
      } else if (signInRef.current) {
        signInRef.current.focus();
      } else {
        closeRef.current?.focus();
      }
    });
  }, [open, user, token]);

  // Escape closes the box and returns focus to the button.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePanel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="floating-ask-title"
          className="fixed inset-x-3 bottom-20 z-40 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-kb-border-strong bg-kb-surface shadow-2xl sm:left-auto sm:right-5 sm:w-[360px]"
        >
          <div className="kb-hero-rule h-[2px] w-full shrink-0" aria-hidden="true" />
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-kb-border px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-kb-crimson text-kb-on-crimson">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M12 4v3" />
                  <rect x="4" y="7" width="16" height="12" rx="4" />
                  <circle cx="9.2" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
                  <circle cx="14.8" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <h2 id="floating-ask-title" className="text-xs font-bold uppercase tracking-wider text-kb-text">
                Ask the match
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={closePanel}
              aria-label="Close Ask the match"
              className="rounded-lg p-1 text-kb-secondary transition-colors hover:bg-kb-raised hover:text-kb-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent"
            >
              ✕
            </button>
          </div>

          <AskTab
            ask={ask}
            user={user}
            token={token}
            isOnline={isOnline}
            onOpenAuth={onOpenAuth}
            compact
            inputRef={inputRef}
            signInRef={signInRef}
          />
        </section>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? closePanel() : setOpen(true))}
        aria-label="Ask the match"
        aria-expanded={open}
        className="fixed bottom-4 right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-kb-crimson text-kb-on-crimson shadow-lg transition-colors hover:bg-kb-crimson-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-text focus-visible:ring-offset-2 focus-visible:ring-offset-kb-bg sm:bottom-5 sm:right-5"
      >
        <RobotIcon />
      </button>
    </>
  );
}
