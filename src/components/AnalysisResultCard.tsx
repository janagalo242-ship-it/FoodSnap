import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Camera,
  Trash2,
  Utensils,
} from "lucide-react";
import type { FoodAnalysisResult } from "../types/food";

interface AnalysisResultCardProps {
  imageDataUrl: string;
  analysis: FoodAnalysisResult;
  analyzedAt?: string;
  isSaved?: boolean;
  isSaving?: boolean;
  onSaveToHistory?: () => void;
  onScanAnother: () => void;
  onBackToHistory?: () => void;
  onDeleteFromHistory?: () => void;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "Analyzed just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently scanned";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AnalysisResultCard({
  imageDataUrl,
  analysis,
  analyzedAt,
  isSaved = false,
  isSaving = false,
  onSaveToHistory,
  onScanAnother,
  onBackToHistory,
  onDeleteFromHistory,
}: AnalysisResultCardProps) {
  const nutrition = analysis.nutritionEstimates;

  return (
    <div className="space-y-6">
      {onBackToHistory && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToHistory}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#1E241E] transition-colors hover:bg-[#F3EDE3] whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to History</span>
          </button>

          {onDeleteFromHistory && (
            <button
              type="button"
              onClick={onDeleteFromHistory}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#B03A2E] transition-colors hover:bg-[#FDF2F0] whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete Scan</span>
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left column: Actual analyzed food photo */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white">
            <div className="relative aspect-[4/3] w-full bg-[#F3EDE3]">
              <img
                src={imageDataUrl}
                alt={
                  analysis.isFoodRecognized
                    ? analysis.foodName
                    : "Uploaded photo for food recognition"
                }
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[#E6DFD3] px-5 py-3.5 text-xs text-[#5B625A]">
              <span>Captured dish photo</span>
              <span className="tabular-nums">{formatDateTime(analyzedAt)}</span>
            </div>
          </div>
        </div>

        {/* Right column: Analysis details */}
        <div className="lg:col-span-7 space-y-5">
          {!analysis.isFoodRecognized ? (
            <div className="rounded-3xl border border-[#E8C5B0] bg-[#FDF0E8] p-6 sm:p-7">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#C85B23]">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#A84414]">
                    Unable to Identify Food
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#1E241E] text-balance">
                    {analysis.foodName || "Photo Unclear or Not Food"}
                  </h2>
                  <p className="text-base leading-relaxed text-[#3E443D]">
                    {analysis.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onScanAnother}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#C85B23] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Scan Another Food</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Dish header & description */}
              <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#3C593E]">
                  <span>FoodSnap Recognition</span>
                  <span aria-hidden="true">·</span>
                  <span>Visual Estimate</span>
                </div>

                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E241E] text-balance">
                  {analysis.foodName}
                </h2>

                <p className="mt-3 text-[15px] leading-relaxed text-[#464D45]">
                  {analysis.description}
                </p>

                {/* Possible Ingredients */}
                {analysis.ingredients.length > 0 && (
                  <div className="mt-6 border-t border-[#E6DFD3] pt-5">
                    <h3 className="text-sm font-semibold text-[#1E241E]">
                      Possible Ingredients
                    </h3>
                    <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                      {analysis.ingredients.map((ingredient, idx) => (
                        <li
                          key={`${ingredient}-${idx}`}
                          className="flex items-center gap-2.5 text-sm text-[#3E443D]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#587A5A]"
                          />
                          <span>{ingredient}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>

              {/* Multiple Foods Breakdown (if > 1 item) */}
              {analysis.detectedItems.length > 1 && (
                <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-7">
                  <div className="flex items-center gap-2">
                    <Utensils
                      className="h-4 w-4 text-[#587A5A]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-semibold text-[#1E241E]">
                      Items Identified on Plate ({analysis.detectedItems.length})
                    </h3>
                  </div>

                  <div className="mt-4 divide-y divide-[#E6DFD3]">
                    {analysis.detectedItems.map((item, idx) => (
                      <div key={`${item.name}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="font-semibold text-[#1E241E]">
                            {item.name}
                          </p>
                          <span className="text-sm font-semibold text-[#C85B23] tabular-nums">
                            {item.estimatedCalories}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#5B625A]">
                          {item.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5B625A] tabular-nums">
                          <span>Protein: {item.estimatedProtein}</span>
                          <span aria-hidden="true">·</span>
                          <span>Carbs: {item.estimatedCarbs}</span>
                          <span aria-hidden="true">·</span>
                          <span>Fat: {item.estimatedFat}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Estimated Nutrition Totals */}
              <section className="rounded-3xl border border-[#E6DFD3] bg-[#EDF3ED]/60 p-6 sm:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1E241E]">
                    Estimated Nutrition
                  </h3>
                  <span className="text-xs font-medium text-[#3C593E]">
                    Visual Estimates Only
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-[#DCE5DC] bg-white p-4">
                    <p className="text-xs font-medium text-[#5B625A]">
                      Est. Calories
                    </p>
                    <p className="mt-1.5 text-lg font-bold text-[#C85B23] tabular-nums">
                      {nutrition.caloriesKcal}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#DCE5DC] bg-white p-4">
                    <p className="text-xs font-medium text-[#5B625A]">
                      Est. Protein
                    </p>
                    <p className="mt-1.5 text-lg font-bold text-[#1E241E] tabular-nums">
                      {nutrition.proteinGrams}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#DCE5DC] bg-white p-4">
                    <p className="text-xs font-medium text-[#5B625A]">
                      Est. Carbs
                    </p>
                    <p className="mt-1.5 text-lg font-bold text-[#1E241E] tabular-nums">
                      {nutrition.carbsGrams}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#DCE5DC] bg-white p-4">
                    <p className="text-xs font-medium text-[#5B625A]">
                      Est. Fat
                    </p>
                    <p className="mt-1.5 text-lg font-bold text-[#1E241E] tabular-nums">
                      {nutrition.fatGrams}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#465747]">
                  {nutrition.note ||
                    "Nutritional figures are AI visual estimates based on visible portions and common recipes; actual values may vary."}
                </p>
              </section>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {onSaveToHistory && (
                  <button
                    type="button"
                    onClick={onSaveToHistory}
                    disabled={isSaved || isSaving}
                    className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isSaved
                        ? "border border-[#587A5A] bg-[#EDF3ED] text-[#3C593E] cursor-default"
                        : "bg-[#587A5A] text-white hover:bg-[#48664A] active:scale-[0.98]"
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Saved to History</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isSaving ? "Saving..." : "Save to History"}
                        </span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onScanAnother}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#C85B23] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Scan Another Food</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
