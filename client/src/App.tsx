import { useEffect, useState } from "react";
import type { AuthMode } from "@/components/auth/auth-dialog";
import { authApi, type AuthUser } from "@/lib/api";
import { DashboardPage } from "@/pages/dashboard-page";
import { LandingPage } from "@/pages/landing-page";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured: "OAuth credentials are not configured yet in server/.env.",
  oauth_denied: "OAuth sign-in was cancelled.",
  oauth_state_invalid: "OAuth state expired or invalid. Please try again.",
  db_unavailable: "Database is not connected. Start MongoDB and check MONGO_URI in server/.env.",
  oauth_failed: "Could not complete OAuth sign-in. Please try again.",
};

function readInitialAuthError() {
  const errCode = new URLSearchParams(window.location.search).get("auth_error");
  return errCode ? OAUTH_ERROR_MESSAGES[errCode] || "Authentication failed." : null;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authError, setAuthError] = useState<string | null>(readInitialAuthError);
  const [authOpen, setAuthOpen] = useState(() => Boolean(readInitialAuthError()));
  const [authMode, setAuthMode] = useState<AuthMode>("login");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("auth_error")) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    authApi
      .me()
      .then(({ user: current }) => setUser(current))
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  const openAuth = (mode: AuthMode) => {
    setAuthError(null);
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleLogout = async () => {
    await authApi.logout().catch(() => {});
    setUser(null);
  };

  if (checkingSession) {
    return <div className="min-h-screen bg-[#0b110e]" />;
  }

  if (user) {
    return <DashboardPage user={user} onLogout={handleLogout} />;
  }

  return (
    <LandingPage
      authOpen={authOpen}
      authMode={authMode}
      authError={authError}
      onOpenAuth={openAuth}
      onModeChange={setAuthMode}
      onErrorChange={setAuthError}
      onAuthSuccess={setUser}
      onCloseAuth={() => setAuthOpen(false)}
    />
  );
}
