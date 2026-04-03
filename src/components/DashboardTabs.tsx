"use client";

import { useState } from "react";
import OverviewTab from "./OverviewTab";
import MstrSection from "./MstrSection";
import BtcTreasurySection from "./BtcTreasurySection";
import StrcSection from "./StrcSection";
import CapitalStructureSection from "./CapitalStructureSection";

const TABS = [
  { id: "overview", label: "Overview", color: "bg-[#3B82F6]" },
  { id: "mstr", label: "MSTR", color: "bg-[#3B82F6]" },
  { id: "btc", label: "BTC Treasury", color: "bg-[#F59E0B]" },
  { id: "strc", label: "STRC", color: "bg-[#10B981]" },
  { id: "capital", label: "Capital & Risk", color: "bg-[#EF4444]" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const TAB_COLORS: Record<TabId, string> = {
  overview: "#3B82F6",
  mstr: "#3B82F6",
  btc: "#F59E0B",
  strc: "#10B981",
  capital: "#EF4444",
};

export default function DashboardTabs() {
  const [active, setActive] = useState<TabId>("overview");

  return (
    <div>
      {/* Tab Bar */}
      <div className="flex gap-0.5 border-b border-slate-200 dark:border-[#1E1E2E] overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap ${
              active === tab.id
                ? "text-slate-900 dark:text-white"
                : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
            }`}
          >
            {tab.label}
            {active === tab.id && (
              <div
                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full"
                style={{ backgroundColor: TAB_COLORS[tab.id] }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {active === "overview" && <OverviewTab />}
        {active === "mstr" && <MstrSection />}
        {active === "btc" && <BtcTreasurySection />}
        {active === "strc" && <StrcSection />}
        {active === "capital" && <CapitalStructureSection />}
      </div>
    </div>
  );
}
