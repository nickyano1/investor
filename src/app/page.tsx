import HeroStrip from "@/components/HeroStrip";
import MstrSection from "@/components/MstrSection";
import BtcTreasurySection from "@/components/BtcTreasurySection";
import StrcSection from "@/components/StrcSection";
import CapitalStructureSection from "@/components/CapitalStructureSection";
import ComparisonSection from "@/components/ComparisonSection";
import ThemeToggle from "@/components/ThemeToggle";

function SectionHeader({
  title,
  color,
  id,
}: {
  title: string;
  color: string;
  id: string;
}) {
  return (
    <div id={id} className="flex items-center gap-3 mb-6 scroll-mt-20">
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
    </div>
  );
}

export default function Dashboard() {
  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#F8FAFC]/80 dark:bg-[#0A0A0F]/80 border-b border-slate-200 dark:border-[#1E1E2E]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-6">
              <h1 className="text-lg font-semibold tracking-tight">
                <span className="text-[#3B82F6]">MSTR</span>
                <span className="text-slate-400 mx-1">&</span>
                <span className="text-[#10B981]">STRC</span>
              </h1>
              <nav className="hidden md:flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                <a
                  href="#mstr"
                  className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  MSTR
                </a>
                <a
                  href="#btc"
                  className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  BTC Treasury
                </a>
                <a
                  href="#strc"
                  className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  STRC
                </a>
                <a
                  href="#capital"
                  className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Capital
                </a>
                <a
                  href="#comparison"
                  className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Compare
                </a>
              </nav>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12 py-8 space-y-12">
        {/* Hero Strip */}
        <section>
          <HeroStrip />
        </section>

        {/* MSTR Section */}
        <section>
          <SectionHeader title="MSTR" color="bg-[#3B82F6]" id="mstr" />
          <MstrSection />
        </section>

        {/* BTC Treasury Section */}
        <section>
          <SectionHeader
            title="BTC Treasury"
            color="bg-[#F59E0B]"
            id="btc"
          />
          <BtcTreasurySection />
        </section>

        {/* STRC Section */}
        <section>
          <SectionHeader title="STRC" color="bg-[#10B981]" id="strc" />
          <StrcSection />
        </section>

        {/* Capital Structure Section */}
        <section>
          <SectionHeader
            title="Capital Structure"
            color="bg-[#EF4444]"
            id="capital"
          />
          <CapitalStructureSection />
        </section>

        {/* Comparison Section */}
        <section>
          <SectionHeader
            title="Performance Comparison"
            color="bg-[#94A3B8]"
            id="comparison"
          />
          <ComparisonSection />
        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-slate-400 dark:text-slate-600 py-8 border-t border-slate-200 dark:border-[#1E1E2E]">
          Data sourced from Strategy investor analytics. Auto-refreshes every 60s.
        </footer>
      </div>
    </main>
  );
}
