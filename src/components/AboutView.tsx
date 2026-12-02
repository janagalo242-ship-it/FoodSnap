import { Camera, Database, ShieldCheck, Sparkles } from "lucide-react";
import { FoodSnapLogo } from "./FoodSnapLogo";

interface AboutViewProps {
  onGoToScan: () => void;
}

export function AboutView({ onGoToScan }: AboutViewProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-9">
        <FoodSnapLogo size={40} showText />
        <h1 className="mt-5 font-display text-3xl font-semibold text-[#1E241E] text-balance">
          Intelligent food recognition built for everyday plates
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5B625A]">
          FoodSnap turns any meal photo into a structured food breakdown. Capture
          a picture with your camera or upload one from your gallery, and our
          server-side Gemini AI vision integration examines the actual dish to
          identify foods, possible ingredients, and visual nutrition estimates.
        </p>

        <div className="mt-6">
          <button
            type="button"
            onClick={onGoToScan}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C85B23] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] whitespace-nowrap"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Try Scanning a Meal</span>
          </button>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDF0E8] text-[#C85B23]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#1E241E]">
            Honest AI Recognition
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5B625A]">
            Every photo is inspected directly by Gemini AI. If an image is too
            blurry or doesn’t show identifiable food, FoodSnap tells you
            honestly instead of guessing.
          </p>
        </div>

        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EDF3ED] text-[#3C593E]">
            <Database className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#1E241E]">
            On-Device Scan History
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5B625A]">
            Saved scans stay stored locally in your browser’s persistent
            database so you can revisit past meals anytime—even after refreshing
            or reopening the app.
          </p>
        </div>

        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3EDE3] text-[#1E241E]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#1E241E]">
            Nutrition Estimate Notice
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5B625A]">
            Calories, protein, carbohydrates, and fat are visual estimates based
            on visible portions and typical recipes. They are informational only
            and not medical advice.
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[#E6DFD3] bg-[#F3EDE3]/60 p-6">
        <h2 className="text-sm font-semibold text-[#1E241E]">
          Supported Photo Formats
        </h2>
        <p className="mt-1.5 text-sm text-[#5B625A]">
          Upload or capture photos in JPG, JPEG, PNG, or WEBP format. Large
          camera images are automatically optimized before analysis for fast
          mobile performance.
        </p>
      </section>
    </div>
  );
}
