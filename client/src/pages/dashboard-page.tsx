import { OrbitLogo } from "@/components/ui/orbit-logo";
import type { AuthUser } from "@/lib/api";

interface DashboardPageProps {
  user: AuthUser;
  onLogout: () => void;
}

export function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const initial = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen bg-[#0b110e] text-[#f1f5f2]">
      <header className="border-b border-white/10 bg-[#101915]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8">
              <OrbitLogo color="#3fb984" />
            </div>
            <span className="text-[20px] font-bold tracking-[-0.02em]">Orbit</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-[#141d19] py-1 pl-1.5 pr-3">
              {user.avatar ? (
                <img src={user.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#2e8b63] text-[12px] font-semibold text-white">
                  {initial}
                </span>
              )}
              <span className="text-[13.5px] font-medium">{user.name}</span>
              <span className="rounded-md bg-[#3fb984]/15 px-1.5 py-0.5 text-[11px] font-medium capitalize text-[#6ee7b7]">
                {user.provider}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="h-9 cursor-pointer rounded-xl border border-white/12 bg-[#141d19] px-3.5 text-[13.5px] font-medium text-[#c6d0c9] transition hover:border-white/25 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-6 py-12">
        <div className="rounded-2xl border border-white/10 bg-[#121b17] p-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#3fb984]">
            Workspace Ready
          </p>
          <h1 className="mt-2 font-['Source_Serif_4',ui-serif,Georgia,serif] text-[36px] font-normal tracking-[-0.02em]">
            Welcome, {user.name}.
          </h1>
          <p className="mt-2 max-w-[620px] text-[15px] leading-relaxed text-[#96a39a]">
            Signed in as <span className="text-[#f1f5f2]">{user.email}</span>. Your Orbit session is active and ready for resume upload and live opportunity matching.
          </p>
        </div>
      </main>
    </div>
  );
}
