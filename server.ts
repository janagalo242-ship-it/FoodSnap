import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, type GenerateContentResponse } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB decoded limit
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const FOODSNAP_SYSTEM_INSTRUCTION = `You are FoodSnap AI, an intelligent food recognition assistant. Carefully examine the actual food image provided by the user. Identify the food or dish shown in the picture. Do not guess or invent information.

Provide the following:
* Food name
* Short description of the dish
* Possible ingredients visible or commonly used in the dish
* Estimated calories
* Estimated protein
* Estimated carbohydrates
* Estimated fat

If the image contains multiple foods, identify the main items separately when possible.

If the image is unclear, blurry, or does not contain identifiable food, explain that you cannot confidently identify it and ask the user to upload another picture.

Never pretend that you successfully recognized food when you did not. Do not invent exact nutritional values. Clearly label all nutrition information as estimates.`;

const FOOD_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isFoodRecognized: {
      type: Type.BOOLEAN,
      description:
        "True only if identifiable food or beverage is clearly visible in the image. False if blurry, unclear, or non-food.",
    },
    foodName: {
      type: Type.STRING,
      description:
        "The recognized name of the food or dish. If multiple dishes, a concise combined title. If not recognized, 'Unidentified Image'.",
    },
    description: {
      type: Type.STRING,
      description:
        "Short description of the dish if recognized. If not recognized, explain clearly why it could not be confidently identified and ask the user to upload another picture.",
    },
    ingredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Possible ingredients visible or commonly used in the dish. Empty array if not recognized.",
    },
    detectedItems: {
      type: Type.ARRAY,
      description:
        "If multiple distinct foods appear in the image, list each main food item separately with its own estimates. Empty or single item if just one dish.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          estimatedCalories: { type: Type.STRING },
          estimatedProtein: { type: Type.STRING },
          estimatedCarbs: { type: Type.STRING },
          estimatedFat: { type: Type.STRING },
        },
        required: [
          "name",
          "description",
          "estimatedCalories",
          "estimatedProtein",
          "estimatedCarbs",
          "estimatedFat",
        ],
      },
    },
    nutritionEstimates: {
      type: Type.OBJECT,
      description:
        "Overall estimated nutritional totals for the dish/plate, clearly phrased as estimates. Use 'Not available' when isFoodRecognized is false.",
      properties: {
        caloriesKcal: {
          type: Type.STRING,
          description: "Estimated calories in kcal, e.g. '~480 kcal (est.)'",
        },
        proteinGrams: {
          type: Type.STRING,
          description: "Estimated protein in grams, e.g. '~26 g (est.)'",
        },
        carbsGrams: {
          type: Type.STRING,
          description: "Estimated carbohydrates in grams, e.g. '~52 g (est.)'",
        },
        fatGrams: {
          type: Type.STRING,
          description: "Estimated fat in grams, e.g. '~16 g (est.)'",
        },
        note: {
          type: Type.STRING,
          description:
            "Brief note stating that all values are visual estimates only.",
        },
      },
      required: [
        "caloriesKcal",
        "proteinGrams",
        "carbsGrams",
        "fatGrams",
        "note",
      ],
    },
  },
  required: [
    "isFoodRecognized",
    "foodName",
    "description",
    "ingredients",
    "detectedItems",
    "nutritionEstimates",
  ],
};

function normalizeMimeType(rawMime: string): string {
  const cleaned = rawMime.trim().toLowerCase();
  if (cleaned === "image/jpg") {
    return "image/jpeg";
  }
  return cleaned;
}

function hasValidImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) {
    return false;
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    const riff = buf.subarray(0, 4).toString("ascii");
    const webp = buf.subarray(8, 12).toString("ascii");
    return riff === "RIFF" && webp === "WEBP";
  }
  return false;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: "20mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.post("/api/analyze-food", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
      } | null;

      if (
        !body ||
        typeof body.imageBase64 !== "string" ||
        typeof body.mimeType !== "string"
      ) {
        res.status(400).json({
          error:
            "Please select or capture a valid food image (JPG, JPEG, PNG, or WEBP).",
        });
        return;
      }

      const rawMime = body.mimeType.trim().toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error:
            "Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP photo.",
        });
        return;
      }
      const mimeType = normalizeMimeType(rawMime);

      const cleanedBase64 = body.imageBase64
        .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "")
        .replace(/\s+/g, "");

      if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
        res.status(400).json({
          error: "Invalid image data. Please try uploading another photo.",
        });
        return;
      }

      const imageBuffer = Buffer.from(cleanedBase64, "base64");
      if (imageBuffer.length === 0) {
        res.status(400).json({
          error: "The uploaded image appears to be empty.",
        });
        return;
      }
      if (imageBuffer.length > MAX_IMAGE_BYTES) {
        res.status(413).json({
          error:
            "Image file is too large. Please choose a photo smaller than 12 MB.",
        });
        return;
      }

      if (!hasValidImageMagicBytes(imageBuffer, mimeType)) {
        res.status(400).json({
          error:
            "The selected file does not match a valid JPG, PNG, or WEBP image.",
        });
        return;
      }

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient();
      } catch {
        res.status(503).json({
          error:
            "Food recognition service is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const callGemini = () =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: cleanedBase64,
                },
              },
              {
                text: "Analyze this image carefully following your instructions. Identify any food or dish visible, or honestly state if the image is unclear, blurry, or does not contain identifiable food.",
              },
            ],
          },
          config: {
            systemInstruction: FOODSNAP_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: FOOD_ANALYSIS_SCHEMA,
          },
        });

      let response: GenerateContentResponse;
      try {
        response = await callGemini();
      } catch (firstErr: unknown) {
        const status = (firstErr as { status?: number })?.status;
        if (status === undefined || status >= 500) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          response = await callGemini();
        } else {
          throw firstErr;
        }
      }

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error:
            "Gemini AI returned an empty response. Please try analyzing the photo again.",
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error:
            "Could not parse the food analysis response. Please try again.",
        });
        return;
      }

      res.json({
        analysis: parsed,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      const status = typeof apiErr?.status === "number" ? apiErr.status : 500;
      const message =
        err instanceof Error ? err.message : "Unknown error analyzing image.";
      const lower = message.toLowerCase();

      if (
        status === 401 ||
        status === 403 ||
        lower.includes("api_key_invalid") ||
        lower.includes("permission_denied") ||
        lower.includes("api key not valid")
      ) {
        res.status(403).json({
          error:
            "Gemini API authorization failed. Please check your GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      if (
        status === 429 ||
        lower.includes("resource_exhausted")
      ) {
        res.status(429).json({
          error:
            "Analysis quota is temporarily busy. Please wait a moment and try again.",
        });
        return;
      }

      if (status === 404 || lower.includes("not_found")) {
        res.status(502).json({
          error:
            "The configured Gemini vision model was not found or is unavailable.",
          detail: message,
        });
        return;
      }

      if (status === 400 || lower.includes("invalid_argument")) {
        res.status(400).json({
          error:
            "The image could not be processed by Gemini AI. Please try another JPG, PNG, or WEBP photo.",
          detail: message,
        });
        return;
      }

      console.error("Food analysis error:", err);
      res.status(500).json({
        error:
          "Something went wrong while analyzing your photo. Please check your connection and try again.",
      });
    }
  });

  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*all", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Application build not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FoodSnap server running on http://localhost:${PORT}`);
  });
}

startServer();
