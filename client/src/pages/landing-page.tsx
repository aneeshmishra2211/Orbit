import { AuthDialog, type AuthMode } from "@/components/auth/auth-dialog";
import { OrbitHero } from "@/components/landing/orbit-hero";
import type { AuthUser } from "@/lib/api";

interface LandingPageProps {
  authOpen: boolean;
  authMode: AuthMode;
  authError: string | null;
  onOpenAuth: (mode: AuthMode) => void;
  onModeChange: (mode: AuthMode) => void;
  onErrorChange: (error: string | null) => void;
  onAuthSuccess: (user: AuthUser) => void;
  onCloseAuth: () => void;
}

export function LandingPage({
  authOpen,
  authMode,
  authError,
  onOpenAuth,
  onModeChange,
  onErrorChange,
  onAuthSuccess,
  onCloseAuth,
}: LandingPageProps) {
  return (
    <>
      <OrbitHero onOpenAuth={onOpenAuth} />
      <AuthDialog
        open={authOpen}
        mode={authMode}
        error={authError}
        onErrorChange={onErrorChange}
        onModeChange={onModeChange}
        onSuccess={onAuthSuccess}
        onClose={onCloseAuth}
      />
    </>
  );
}
