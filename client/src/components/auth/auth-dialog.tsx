import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { OrbitLogo } from "@/components/ui/orbit-logo";
import { authApi, type AuthUser } from "@/lib/api";

export type AuthMode = "login" | "signup";

interface AuthDialogProps {
  open: boolean;
  mode: AuthMode;
  error: string | null;
  onErrorChange: (error: string | null) => void;
  onModeChange: (mode: AuthMode) => void;
  onSuccess: (user: AuthUser) => void;
  onClose: () => void;
}

export function AuthDialog({
  open,
  mode,
  error,
  onErrorChange,
  onModeChange,
  onSuccess,
  onClose,
}: AuthDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const switchMode = (next: AuthMode) => {
    onErrorChange(null);
    onModeChange(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorChange(null);
    setSubmitting(true);
    try {
      const { user } =
        mode === "login"
          ? await authApi.login({ email, password })
          : await authApi.register({ name, email, password });
      onSuccess(user);
      onClose();
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = (provider: "google" | "github") => {
    window.location.href = `/api/auth/${provider}`;
  };

  const isSignup = mode === "signup";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="orbit-auth-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060a08]/55 px-4 backdrop-blur-[6px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[400px] rounded-2xl border border-white/10 bg-[#121b17]/95 p-7 text-[#f1f5f2] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.05)] backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-[#96a39a] transition-colors hover:bg-[#3fb984]/15 hover:text-[#6ee7b7]"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>

            <div className="mb-4 flex items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#2e8b63] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_18px_-6px_rgba(63,185,132,0.5)]">
                <div className="h-6 w-6">
                  <OrbitLogo color="#ffffff" />
                </div>
              </div>
              <span className="text-[18px] font-bold tracking-[-0.02em]">Orbit</span>
            </div>

            <h2
              id="orbit-auth-title"
              className="font-['Source_Serif_4',ui-serif,Georgia,serif] text-[28px] leading-tight tracking-[-0.02em] font-normal text-[#f1f5f2]"
            >
              {isSignup ? "Create your account" : "Sign in to Orbit"}
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#96a39a]">
              {isSignup
                ? "Start matching your resume with live openings."
                : "Welcome back — track your matched opportunities."}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleOAuth("google")}
                className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#18241e] text-[13.5px] font-medium text-[#f1f5f2] transition hover:border-white/25 hover:bg-[#1e2d26]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                Google
              </button>

              <button
                type="button"
                onClick={() => handleOAuth("github")}
                className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#18241e] text-[13.5px] font-medium text-[#f1f5f2] transition hover:border-white/25 hover:bg-[#1e2d26]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.96 10.96 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                GitHub
              </button>
            </div>

            <div className="my-4 flex items-center gap-3 text-[12px] text-[#7b887f]">
              <span className="h-px flex-1 bg-white/10" />
              <span>or</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {isSignup && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-[12.5px] font-medium text-[#c6d0c9]">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="h-10 w-full rounded-xl border border-white/12 bg-[#0d1411] px-3.5 text-[14px] text-[#f1f5f2] placeholder:text-[#637067] outline-none transition focus:border-[#3fb984] focus:bg-[#101915] focus:ring-3 focus:ring-[#3fb984]/20"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-[12.5px] font-medium text-[#c6d0c9]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-xl border border-white/12 bg-[#0d1411] px-3.5 text-[14px] text-[#f1f5f2] placeholder:text-[#637067] outline-none transition focus:border-[#3fb984] focus:bg-[#101915] focus:ring-3 focus:ring-[#3fb984]/20"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-[12.5px] font-medium text-[#c6d0c9]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 w-full rounded-xl border border-white/12 bg-[#0d1411] pl-3.5 pr-10 text-[14px] text-[#f1f5f2] placeholder:text-[#637067] outline-none transition focus:border-[#3fb984] focus:bg-[#101915] focus:ring-3 focus:ring-[#3fb984]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#96a39a] hover:text-[#6ee7b7]"
                  >
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z" />
                      <circle cx="10" cy="10" r="2.2" />
                      {showPassword && <path d="M3 17L17 3" />}
                    </svg>
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-3.5 py-2.5 text-[13px] text-[#fcd34d]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 h-10.5 w-full cursor-pointer rounded-xl bg-[#2e8b63] text-[14px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-10px_rgba(63,185,132,0.55)] transition hover:-translate-y-px hover:bg-[#359e70] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? isSignup
                    ? "Creating account..."
                    : "Signing in..."
                  : isSignup
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <p className="mt-4 text-center text-[13px] text-[#96a39a]">
              {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isSignup ? "login" : "signup")}
                className="cursor-pointer font-semibold text-[#6ee7b7] hover:underline"
              >
                {isSignup ? "Sign in" : "Create one"}
              </button>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
