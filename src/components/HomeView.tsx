import { useRef, useState } from "react";
import { ArrowRight, Camera, ChevronRight, ImageUp, Utensils } from "lucide-react";
import type { SavedFoodScan } from "../types/food";
import { FoodSnapLogo } from "./FoodSnapLogo";

interface HomeViewProps {
  recentScans: SavedFoodScan[];
  onStartCameraScan: () => void;
  onSelectPhotoFile: (file: File) => void;
  onOpenHistory: () => void;
  onOpenSavedScan: (scan: SavedFoodScan) => void;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function HomeView({
  recentScans,
  onStartCameraScan,
  onSelectPhotoFile,
  onOpenHistory,
  onOpenSavedScan,
}: HomeViewProps) {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectPhotoFile(file);
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-10">
      {/* Hidden Gallery Input */}
      <input
        ref={uploadInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleFileChange}
        aria-label="Upload a food photo from your device"
      />

      {/* Welcome Hero Section */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-9 lg:col-span-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3C593E]">
              <FoodSnapLogo size={28} showText={false} />
              <span>FoodSnap AI</span>
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1E241E] leading-[1.12] text-balance">
              Discover what’s on your plate!
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5B625A]">
              Snap a photo of any meal or upload one from your gallery. FoodSnap
              identifies the dish, highlights likely ingredients, and shares
              clear estimated nutrition in seconds.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onStartCameraScan}
              className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-full bg-[#C85B23] px-7 py-3.5 text-base font-semibold text-white transition-colors duration-150 hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23]"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              <span>Scan Food</span>
            </button>

            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-full border border-[#587A5A] bg-[#EDF3ED] px-7 py-3.5 text-base font-semibold text-[#3C593E] transition-colors duration-150 hover:bg-[#E1ECE1] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#587A5A]"
            >
              <ImageUp className="h-5 w-5" aria-hidden="true" />
              <span>Upload Photo</span>
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-[#F3EDE3] lg:col-span-5">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/foodsnap_welcome_plate_1796178816359.jpg"
              alt="Ceramic plate with fresh sage leaves on a warm cream linen table"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-56 w-full object-cover sm:h-72 lg:h-full"
            />
          ) : (
            <div className="flex h-56 w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#F3EDE3] to-[#EDF3ED] p-6 text-center sm:h-72 lg:h-full">
              <Utensils
                className="h-10 w-10 text-[#587A5A]"
                aria-hidden="true"
              />
              <p className="font-display text-lg font-medium text-[#1E241E]">
                Real-Time Plate Recognition
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Recently Scanned Foods */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-[#1E241E]">
            Recently Scanned Foods
          </h2>
          {recentScans.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#C85B23] hover:text-[#B64E1B] whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentScans.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8CFC0] bg-white/70 p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF3ED] text-[#587A5A]">
              <Utensils className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-[#1E241E]">
              No scanned dishes yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#5B625A]">
              Take a picture of your meal or upload an existing photo, then tap
              Analyze Food and save your favorites here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentScans.slice(0, 4).map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => onOpenSavedScan(scan)}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white text-left transition-colors hover:border-[#C85B23]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85B23]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EDE3]">
                  <img
                    src={scan.imageDataUrl}
                    alt={scan.analysis.foodName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-semibold text-[#1E241E] line-clamp-1">
                      {scan.analysis.foodName}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-[#5B625A] tabular-nums">
                      <span>{formatShortDate(scan.analyzedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#C85B23]">
                        {scan.analysis.nutritionEstimates.caloriesKcal}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#3C593E]">
                    <span>Open analysis</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
