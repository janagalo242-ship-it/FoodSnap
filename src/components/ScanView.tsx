import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  ImageUp,
  Loader2,
  RefreshCw,
  ScanLine,
  SwitchCamera,
  Trash2,
  X,
} from "lucide-react";
import type { FoodAnalysisResult, PreparedImage } from "../types/food";
import { prepareImageForAnalysis } from "../utils/image";
import { AnalysisResultCard } from "./AnalysisResultCard";

interface ScanViewProps {
  pendingImage: PreparedImage | null;
  onClearPendingImage: () => void;
  autoOpenCameraSignal: number;
  onSaveResult: (
    imageDataUrl: string,
    analysis: FoodAnalysisResult,
    analyzedAt: string,
  ) => Promise<void>;
}

export function ScanView({
  pendingImage,
  onClearPendingImage,
  autoOpenCameraSignal,
  onSaveResult,
}: ScanViewProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedImage, setSelectedImage] = useState<PreparedImage | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment",
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<FoodAnalysisResult | null>(null);
  const [analyzedAt, setAnalyzedAt] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  }, []);

  const startLiveCamera = useCallback(
    async (requestedFacing: "environment" | "user") => {
      setCameraError(null);
      setImageError(null);
      setAnalysisError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Live camera preview is not supported in this browser. Use Take Photo with Device Camera or Upload Photo below.",
        );
        return;
      }

      stopCameraStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setIsCameraOpen(true);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message.toLowerCase() : "";
        if (msg.includes("permission") || msg.includes("notallowed")) {
          setCameraError(
            "Camera access was denied. Allow camera permission in your browser settings, or use Take Photo with Device Camera / Upload Photo below.",
          );
        } else {
          setCameraError(
            "No live camera was detected on this device. You can still take a photo with your device camera or upload from gallery.",
          );
        }
      }
    },
    [stopCameraStream],
  );

  // Attach active MediaStream whenever video element renders
  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [isCameraOpen]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };
  }, []);

  // Receive photo picked from Home screen
  useEffect(() => {
    if (pendingImage) {
      stopCameraStream();
      setSelectedImage(pendingImage);
      setAnalysisResult(null);
      setAnalysisError(null);
      setImageError(null);
      setIsSaved(false);
      onClearPendingImage();
    }
  }, [pendingImage, onClearPendingImage, stopCameraStream]);

  // Auto-open live camera when triggered via Home "Scan Food" CTA
  useEffect(() => {
    if (autoOpenCameraSignal > 0 && !pendingImage) {
      setSelectedImage(null);
      setAnalysisResult(null);
      setAnalysisError(null);
      setIsSaved(false);
      void startLiveCamera(facingMode);
    }
    // Only re-run when autoOpenCameraSignal increments
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCameraSignal]);

  const handleFilePicked = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    setAnalysisError(null);
    setCameraError(null);
    stopCameraStream();

    try {
      const prepared = await prepareImageForAnalysis(file);
      setSelectedImage(prepared);
      setAnalysisResult(null);
      setIsSaved(false);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : "Could not load that image. Please try a JPG, PNG, or WEBP file.",
      );
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError("Camera is still warming up. Please try capturing again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setCameraError("Could not capture image from camera.");
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setCameraError("Failed to capture photo. Please try again.");
          return;
        }
        stopCameraStream();
        try {
          const prepared = await prepareImageForAnalysis(
            blob,
            `foodsnap-${Date.now()}.jpg`,
          );
          setSelectedImage(prepared);
          setAnalysisResult(null);
          setAnalysisError(null);
          setIsSaved(false);
        } catch (err) {
          setImageError(
            err instanceof Error
              ? err.message
              : "Failed to process captured photo.",
          );
        }
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextFacing);
    void startLiveCamera(nextFacing);
  };

  const handleRemovePhoto = () => {
    stopCameraStream();
    setSelectedImage(null);
    setAnalysisResult(null);
    setAnalysisError(null);
    setImageError(null);
    setIsSaved(false);
  };

  const handleAnalyzeFood = async () => {
    if (!selectedImage || isAnalyzing) {
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);
    setIsSaved(false);

    try {
      const response = await fetch("/api/analyze-food", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mimeType,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        analysis?: FoodAnalysisResult;
        analyzedAt?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.analysis) {
        throw new Error(
          data?.error ||
            "Could not analyze this food photo right now. Please try again.",
        );
      }

      setAnalysisResult(data.analysis);
      setAnalyzedAt(data.analyzedAt ?? new Date().toISOString());
    } catch (err) {
      if (err instanceof TypeError) {
        setAnalysisError(
          "Network error while contacting FoodSnap AI. Please check your connection and try again.",
        );
      } else {
        setAnalysisError(
          err instanceof Error
            ? err.message
            : "Something went wrong while analyzing your food.",
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToHistory = async () => {
    if (!selectedImage || !analysisResult || !analysisResult.isFoodRecognized || isSaved) {
      return;
    }
    setIsSaving(true);
    try {
      await onSaveResult(
        selectedImage.dataUrl,
        analysisResult,
        analyzedAt ?? new Date().toISOString(),
      );
      setIsSaved(true);
    } finally {
      setIsSaving(false);
    }
  };

  // Result view
  if (analysisResult && selectedImage && !isAnalyzing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E241E]">
              Food Analysis Results
            </h1>
            <p className="mt-1 text-sm text-[#5B625A]">
              Analyzed directly from your photo with Gemini AI
            </p>
          </div>
        </div>

        <AnalysisResultCard
          imageDataUrl={selectedImage.dataUrl}
          analysis={analysisResult}
          analyzedAt={analyzedAt}
          isSaved={isSaved}
          isSaving={isSaving}
          onSaveToHistory={
            analysisResult.isFoodRecognized ? handleSaveToHistory : undefined
          }
          onScanAnother={handleRemovePhoto}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hidden File Inputs */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          void handleFilePicked(e.target.files?.[0]);
          e.target.value = "";
        }}
        aria-label="Take a food photo using device camera"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          void handleFilePicked(e.target.files?.[0]);
          e.target.value = "";
        }}
        aria-label="Choose a food photo from your gallery"
      />

      {/* Page Heading */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E241E]">
          Scan Your Meal
        </h1>
        <p className="mt-1 text-sm text-[#5B625A]">
          Take a picture with your camera or upload a JPG, PNG, or WEBP photo to
          recognize your food.
        </p>
      </div>

      {/* Validation / Camera / API Error Banner */}
      {(imageError || cameraError || analysisError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#E8C5B0] bg-[#FDF0E8] p-4 text-sm text-[#8F350C]"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#C85B23]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">
              {analysisError
                ? "Analysis Error"
                : imageError
                  ? "Invalid Image"
                  : "Camera Notice"}
            </p>
            <p className="leading-relaxed">
              {analysisError ?? imageError ?? cameraError}
            </p>
          </div>
        </div>
      )}

      {/* Main Scan Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          {isCameraOpen ? (
            /* Live Camera Viewfinder */
            <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-[#1E241E]">
              <div className="relative aspect-[4/3] w-full bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                {/* Viewfinder framing corners */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-6 rounded-2xl border border-white/30"
                />

                <button
                  type="button"
                  onClick={stopCameraStream}
                  aria-label="Close camera"
                  className="absolute right-3 top-3 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 bg-[#FAF7F2] px-5 py-4">
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#1E241E] transition-colors hover:bg-[#F3EDE3] whitespace-nowrap"
                >
                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                  <span>Flip</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCaptureFrame()}
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#C85B23] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Take Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#1E241E] transition-colors hover:bg-[#F3EDE3] whitespace-nowrap"
                >
                  <ImageUp className="h-4 w-4" aria-hidden="true" />
                  <span>Gallery</span>
                </button>
              </div>
            </div>
          ) : selectedImage ? (
            /* Selected / Captured Image Preview */
            <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white">
              <div className="relative flex min-h-[280px] max-h-[460px] w-full items-center justify-center bg-[#F3EDE3]">
                <img
                  src={selectedImage.dataUrl}
                  alt="Selected food preview ready for analysis"
                  referrerPolicy="no-referrer"
                  className="max-h-[460px] w-full object-contain"
                />

                {isAnalyzing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F2]/90 backdrop-blur-sm p-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF0E8] text-[#C85B23]">
                      <Loader2
                        className="h-7 w-7 animate-spin"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-4 font-display text-xl font-semibold text-[#1E241E]">
                      Gemini AI is analyzing your food…
                    </p>
                    <p className="mt-1.5 text-sm text-[#5B625A]">
                      Inspecting ingredients and estimating nutrition from your
                      photo
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD3] px-5 py-3.5 text-xs text-[#5B625A]">
                <span className="truncate max-w-[220px]">
                  {selectedImage.fileName}
                </span>
                <span className="tabular-nums">
                  {Math.max(1, Math.round(selectedImage.sizeBytes / 1024))} KB
                </span>
              </div>
            </div>
          ) : (
            /* Empty Capture / Upload Dropzone */
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D8CFC0] bg-white px-6 py-12 text-center sm:py-16">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FDF0E8] text-[#C85B23]">
                <ScanLine className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#1E241E]">
                No food photo selected yet
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#5B625A]">
                Open your camera to snap a fresh photo or choose an image from
                your gallery. Supported formats: JPG, JPEG, PNG, and WEBP.
              </p>

              <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void startLiveCamera(facingMode)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#C85B23] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B64E1B] active:scale-[0.98] whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Open Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-[#587A5A] bg-[#EDF3ED] px-5 py-3 text-sm font-semibold text-[#3C593E] transition-colors hover:bg-[#E1ECE1] active:scale-[0.98] whitespace-nowrap"
                >
                  <ImageUp className="h-4 w-4" aria-hidden="true" />
                  <span>Upload Photo</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-semibold text-[#5B625A] underline-offset-4 hover:text-[#1E241E] hover:underline"
              >
                Or open native device camera directly
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Actions & Photo Tips */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
            <h2 className="text-base font-semibold text-[#1E241E]">
              Analyze &amp; Photo Controls
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5B625A]">
              {selectedImage
                ? "Your photo is ready. Tap Analyze Food to send this image to Gemini AI."
                : "Select or capture a food photo first before running an analysis."}
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => void handleAnalyzeFood()}
                disabled={!selectedImage || isAnalyzing}
                className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-base font-semibold transition-colors whitespace-nowrap ${
                  !selectedImage || isAnalyzing
                    ? "cursor-not-allowed bg-[#E6DFD3] text-[#7A8079]"
                    : "bg-[#C85B23] text-white hover:bg-[#B64E1B] active:scale-[0.98]"
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2
                      className="h-5 w-5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Analyzing…</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="h-5 w-5" aria-hidden="true" />
                    <span>Analyze Food</span>
                  </>
                )}
              </button>

              {selectedImage && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={isAnalyzing}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-6 py-3 text-sm font-semibold text-[#1E241E] transition-colors hover:bg-[#F3EDE3] disabled:opacity-50 whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4 text-[#B03A2E]" aria-hidden="true" />
                  <span>Remove Photo</span>
                </button>
              )}

              {!isCameraOpen && selectedImage && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void startLiveCamera(facingMode)}
                    disabled={isAnalyzing}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-semibold text-[#1E241E] transition-colors hover:bg-[#F3EDE3] disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retake Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={isAnalyzing}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-semibold text-[#1E241E] transition-colors hover:bg-[#F3EDE3] disabled:opacity-50 whitespace-nowrap"
                  >
                    <ImageUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Change Photo</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-[#F3EDE3]/60 p-6">
            <h3 className="text-sm font-semibold text-[#1E241E]">
              Tips for Clear Recognition
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#5B625A]">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#587A5A]"
                />
                <span>Center the whole plate or bowl in good natural light.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#587A5A]"
                />
                <span>Keep the lens steady so textures and garnishes stay sharp.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#587A5A]"
                />
                <span>
                  If multiple dishes are on the table, FoodSnap identifies the
                  main items separately.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
