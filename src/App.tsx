import { useCallback, useEffect, useState } from "react";
import { AboutView } from "./components/AboutView";
import { BottomNav } from "./components/BottomNav";
import { HistoryView } from "./components/HistoryView";
import { HomeView } from "./components/HomeView";
import { ScanView } from "./components/ScanView";
import { TopBar } from "./components/TopBar";
import type {
  AppTab,
  FoodAnalysisResult,
  PreparedImage,
  SavedFoodScan,
} from "./types/food";
import { deleteScan, getAllScans, saveScan } from "./utils/historyDb";
import { createHistoryImage, prepareImageForAnalysis } from "./utils/image";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [scans, setScans] = useState<SavedFoodScan[]>([]);
  const [selectedHistoryScan, setSelectedHistoryScan] =
    useState<SavedFoodScan | null>(null);
  const [pendingScanImage, setPendingScanImage] =
    useState<PreparedImage | null>(null);
  const [autoOpenCameraSignal, setAutoOpenCameraSignal] = useState(0);
  const [homeUploadError, setHomeUploadError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void getAllScans().then((loaded) => {
      if (mounted) {
        setScans(loaded);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleNavigate = useCallback((tab: AppTab) => {
    setHomeUploadError(null);
    if (tab !== "history") {
      setSelectedHistoryScan(null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleStartCameraScan = useCallback(() => {
    setHomeUploadError(null);
    setPendingScanImage(null);
    setActiveTab("scan");
    setAutoOpenCameraSignal((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleHomeUploadPhoto = useCallback(async (file: File) => {
    setHomeUploadError(null);
    try {
      const prepared = await prepareImageForAnalysis(file);
      setPendingScanImage(prepared);
      setActiveTab("scan");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setHomeUploadError(
        err instanceof Error
          ? err.message
          : "Could not load that image. Please choose a JPG, JPEG, PNG, or WEBP photo.",
      );
    }
  }, []);

  const handleClearPendingImage = useCallback(() => {
    setPendingScanImage(null);
  }, []);

  const handleSaveResult = useCallback(
    async (
      imageDataUrl: string,
      analysis: FoodAnalysisResult,
      analyzedAt: string,
    ) => {
      const storedImage = await createHistoryImage(imageDataUrl);
      const newScan: SavedFoodScan = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        imageDataUrl: storedImage,
        analyzedAt,
        analysis,
      };
      await saveScan(newScan);
      setScans((prev) => [newScan, ...prev]);
    },
    [],
  );

  const handleDeleteScan = useCallback(async (id: string) => {
    await deleteScan(id);
    setScans((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleOpenSavedScan = useCallback((scan: SavedFoodScan) => {
    setSelectedHistoryScan(scan);
    setActiveTab("history");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1E241E]">
      <TopBar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onQuickScan={handleStartCameraScan}
      />

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-14 md:pt-8">
        {homeUploadError && activeTab === "home" && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-[#E8C5B0] bg-[#FDF0E8] px-4 py-3 text-sm text-[#8F350C]"
          >
            {homeUploadError}
          </div>
        )}

        {activeTab === "home" && (
          <HomeView
            recentScans={scans}
            onStartCameraScan={handleStartCameraScan}
            onSelectPhotoFile={(file) => void handleHomeUploadPhoto(file)}
            onOpenHistory={() => handleNavigate("history")}
            onOpenSavedScan={handleOpenSavedScan}
          />
        )}

        {activeTab === "scan" && (
          <ScanView
            pendingImage={pendingScanImage}
            onClearPendingImage={handleClearPendingImage}
            autoOpenCameraSignal={autoOpenCameraSignal}
            onSaveResult={handleSaveResult}
          />
        )}

        {activeTab === "history" && (
          <HistoryView
            scans={scans}
            selectedScan={selectedHistoryScan}
            onSelectScan={setSelectedHistoryScan}
            onDeleteScan={(id) => void handleDeleteScan(id)}
            onGoToScan={handleStartCameraScan}
          />
        )}

        {activeTab === "about" && (
          <AboutView onGoToScan={handleStartCameraScan} />
        )}
      </main>

      <BottomNav activeTab={activeTab} onNavigate={handleNavigate} />
    </div>
  );
}
