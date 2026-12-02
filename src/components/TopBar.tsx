import { Camera } from "lucide-react";
import type { AppTab } from "../types/food";
import { FoodSnapLogo } from "./FoodSnapLogo";

interface TopBarProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  onQuickScan: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: "home", label: "Home" },
  { id: "scan", label: "Scan" },
  { id: "history", label: "History" },
  { id: "about", label: "About" },
];

export function TopBar({ activeTab, onNavigate, onQuickScan }: TopBarProps) {
  return (
    <header className="border-b border-[#E6DFD3] bg-[#FAF7F2]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="inline-flex min-h-[44px] items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23] shrink-0"
          aria-label="Go to FoodSnap Home"
        >
          <FoodSnapLogo size={34} showText />
        </button>

        {/* Zone 2: 4 single-line nav links on desktop */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] px-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23] ${
                  isActive
                    ? "border-[#C85B23] text-[#1E241E]"
                    : "border-transparent text-[#5B625A] hover:text-[#1E241E]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickScan}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C85B23] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Scan Food</span>
          </button>
        </div>
      </div>
    </header>
  );
}
