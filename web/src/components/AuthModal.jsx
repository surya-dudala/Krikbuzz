import { useEffect, useState } from "react";

export default function AuthModal({ open, onClose, onLogin, onSignup }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await onSignup({ name, email, password });
      } else {
        await onLogin({ email, password });
      }
      setName("");
      setEmail("");
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-kb-backdrop p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-kb-border-strong bg-kb-surface p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="auth-modal-title" className="text-lg font-bold text-kb-text">
            {mode === "login" ? "Sign in to Krikbuzz" : "Create your fan account"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-kb-secondary hover:bg-kb-raised hover:text-kb-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-kb-border bg-kb-input p-1">
          {["login", "signup"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border ${
                mode === m
                  ? "bg-kb-raised text-kb-text"
                  : "text-kb-muted hover:text-kb-text"
              }`}
            >
              {m === "login" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-kb-secondary">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-kb-border-strong bg-kb-input px-3 py-2 text-sm text-kb-text placeholder-kb-muted focus:border-kb-accent-border focus:outline-none focus:ring-2 focus:ring-kb-accent-border"
                placeholder="Your name"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-kb-secondary">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="mt-1 w-full rounded-lg border border-kb-border-strong bg-kb-input px-3 py-2 text-sm text-kb-text placeholder-kb-muted focus:border-kb-accent-border focus:outline-none focus:ring-2 focus:ring-kb-accent-border"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-kb-secondary">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              className="mt-1 w-full rounded-lg border border-kb-border-strong bg-kb-input px-3 py-2 text-sm text-kb-text placeholder-kb-muted focus:border-kb-accent-border focus:outline-none focus:ring-2 focus:ring-kb-accent-border"
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-kb-danger-border bg-kb-danger-surface px-3 py-2 text-xs text-kb-danger-text">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg border border-kb-accent-border bg-kb-accent py-2.5 text-sm font-semibold text-kb-on-accent hover:bg-kb-accent-hover disabled:cursor-not-allowed disabled:border-kb-border disabled:bg-kb-raised disabled:text-kb-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-accent-border"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
