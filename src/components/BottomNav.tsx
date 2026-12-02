import { Camera, Clock, Home, Info } from "lucide-react";
import type { AppTab } from "../types/food";

interface BottomNavProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
}

const TABS: Array<{
  id: AppTab;
  label: string;
  Icon: typeof Home;
}> = [
  { id: "home", label: "Home", Icon: Home },
  { id: "scan", label: "Scan", Icon: Camera },
  { id: "history", label: "History", Icon: Clock },
  { id: "about", label: "About", Icon: Info },
];

export function BottomNav({ activeTab, onNavigate }: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E6DFD3] bg-[#FAF7F2]/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-2">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23] ${
                isActive
                  ? "text-[#C85B23]"
                  : "text-[#5B625A] hover:text-[#1E241E]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 h-0.5 w-6 rounded-full bg-[#C85B23]"
                />
              )}
              <Icon
                className="h-[22px] w-[22px]"
                strokeWidth={isActive ? 2.4 : 1.9}
                aria-hidden="true"
              />
              <span className="mt-1 text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
