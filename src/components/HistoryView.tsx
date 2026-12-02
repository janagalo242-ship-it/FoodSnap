import { Camera, ChevronRight, Clock, Trash2 } from "lucide-react";
import type { SavedFoodScan } from "../types/food";
import { AnalysisResultCard } from "./AnalysisResultCard";

interface HistoryViewProps {
  scans: SavedFoodScan[];
  selectedScan: SavedFoodScan | null;
  onSelectScan: (scan: SavedFoodScan | null) => void;
  onDeleteScan: (id: string) => void;
  onGoToScan: () => void;
}

function formatScanDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Saved scan";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function HistoryView({
  scans,
  selectedScan,
  onSelectScan,
  onDeleteScan,
  onGoToScan,
}: HistoryViewProps) {
  if (selectedScan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E241E]">
            Saved Food Analysis
          </h1>
          <p className="mt-1 text-sm text-[#5B625A]">
            Viewing saved dish from your scan history
          </p>
        </div>

        <AnalysisResultCard
          imageDataUrl={selectedScan.imageDataUrl}
          analysis={selectedScan.analysis}
          analyzedAt={selectedScan.analyzedAt}
          onBackToHistory={() => onSelectScan(null)}
          onDeleteFromHistory={() => {
            onDeleteScan(selectedScan.id);
            onSelectScan(null);
          }}
          onScanAnother={onGoToScan}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E241E]">
            Scan History
          </h1>
          <p className="mt-1 text-sm text-[#5B625A]">
            {scans.length === 0
              ? "Your saved food analyses appear here across sessions."
              : `${scans.length} saved ${scans.length === 1 ? "dish" : "dishes"} stored on this device.`}
          </p>
        </div>
      </div>

      {scans.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D8CFC0] bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF3ED] text-[#587A5A]">
            <Clock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[#1E241E]">
            No saved food scans yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5B625A]">
            After Gemini AI recognizes a dish, tap Save to History to keep the
            photo, ingredients, and estimated macros here even after refreshing.
          </p>
          <button
            type="button"
            onClick={onGoToScan}
            className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C85B23] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] whitespace-nowrap"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Scan Food Now</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scans.map((scan) => (
            <article
              key={scan.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white transition-colors hover:border-[#C85B23]/60"
            >
              <button
                type="button"
                onClick={() => onSelectScan(scan)}
                className="group text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EDE3]">
                  <img
                    src={scan.imageDataUrl}
                    alt={scan.analysis.foodName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 pb-3">
                  <h2 className="font-display text-lg font-semibold text-[#1E241E] line-clamp-1">
                    {scan.analysis.foodName}
                  </h2>
                  <p className="mt-1 text-xs text-[#5B625A] tabular-nums">
                    {formatScanDate(scan.analyzedAt)}
                  </p>
                  <p className="mt-2.5 text-sm text-[#464D45] line-clamp-2">
                    {scan.analysis.description}
                  </p>
                </div>
              </button>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E6DFD3] px-5 py-3">
                <button
                  type="button"
                  onClick={() => onSelectScan(scan)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#3C593E] hover:text-[#2A422C] whitespace-nowrap"
                >
                  <span>View Details</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#C85B23] tabular-nums">
                    {scan.analysis.nutritionEstimates.caloriesKcal}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteScan(scan.id)}
                    aria-label={`Delete ${scan.analysis.foodName} from history`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#5B625A] transition-colors hover:bg-[#FDF2F0] hover:text-[#B03A2E]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
