import HeroStrip from "@/components/HeroStrip";
import AlertsBanner from "@/components/AlertsBanner";
import DashboardTabs from "@/components/DashboardTabs";
import ThemeToggle from "@/components/ThemeToggle";

export default function Dashboard() {
  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#F8FAFC]/80 dark:bg-[#0A0A0F]/80 border-b border-slate-200 dark:border-[#1E1E2E]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12">
          <div className="flex items-center justify-between h-14">
            <h1 className="text-lg font-semibold tracking-tight">
              <span className="text-slate-400 dark:text-slate-500">Strategy</span>
              <span className="text-slate-300 dark:text-slate-600 mx-1.5">|</span>
              <span className="text-[#3B82F6]">MSTR</span>
              <span className="text-slate-300 dark:text-slate-600 mx-1">&middot;</span>
              <span className="text-[#10B981]">STRC</span>
            </h1>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500">
                Auto-refreshes every 60s
              </span>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12 py-6 space-y-8">
        <HeroStrip />
        <AlertsBanner />
        <DashboardTabs />
      </div>
    </main>
  );
}
