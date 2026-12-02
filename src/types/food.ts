export type AppTab = "home" | "scan" | "history" | "about";

export interface DetectedFoodItem {
  name: string;
  description: string;
  estimatedCalories: string;
  estimatedProtein: string;
  estimatedCarbs: string;
  estimatedFat: string;
}

export interface NutritionEstimates {
  caloriesKcal: string;
  proteinGrams: string;
  carbsGrams: string;
  fatGrams: string;
  note: string;
}

export interface FoodAnalysisResult {
  isFoodRecognized: boolean;
  foodName: string;
  description: string;
  ingredients: string[];
  detectedItems: DetectedFoodItem[];
  nutritionEstimates: NutritionEstimates;
}

export interface SavedFoodScan {
  id: string;
  imageDataUrl: string;
  analyzedAt: string;
  analysis: FoodAnalysisResult;
}

export interface PreparedImage {
  dataUrl: string;
  base64: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  fileName: string;
  sizeBytes: number;
}
