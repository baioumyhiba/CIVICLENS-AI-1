/**
 * CIVICLENS AI — Local (On-Device) AI Service
 *
 * Selectively integrated from PR #1 (`feature/hybrid-ai-review`), adapted to:
 *  - Run strictly `InferenceMode.ONLY_ON_DEVICE` via Chrome's built-in Prompt API
 *    (Gemini Nano) through Firebase AI Logic (`firebase/ai`).
 *  - NEVER fall back to Gemini Cloud or send report data off-device.
 *  - Return `AIResult` 100% compatible with `cloudAI.ts`.
 *  - Report accurate availability and model download progress.
 */

import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
} from "firebase/ai";
import app from "@/lib/firebase";
import { buildReportAnalysisPrompt } from "@/lib/aiPrompts";
import {
  AI_ANALYSIS_CATEGORIES,
  AI_SEVERITY_LEVELS,
  AI_PRIORITY_LEVELS,
  type AIAnalysis,
  type AIResult,
  type ReportAnalysisInput,
  type OnDeviceAvailability,
} from "./aiTypes";

export const LOCAL_MODEL_LABEL = "Gemini Nano (Chrome Built-in AI)";

interface LanguageModelMonitor {
  addEventListener: (
    type: "downloadprogress",
    listener: (event: { loaded: number; total: number }) => void
  ) => void;
}

interface ChromeLanguageModelAPI {
  availability?: (options?: unknown) => Promise<string>;
  create?: (options?: {
    expectedInputs?: Array<{ type: string; languages?: string[] }>;
    expectedOutputs?: Array<{ type: string; languages?: string[] }>;
    monitor?: (monitor: LanguageModelMonitor) => void;
  }) => Promise<{ destroy?: () => void }>;
}

const LANGUAGE_MODEL_OPTIONS = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

const onDeviceResponseConstraint = {
  type: "object",
  properties: {
    category: {
      type: "string",
      enum: [...AI_ANALYSIS_CATEGORIES],
    },
    severity: {
      type: "string",
      enum: [...AI_SEVERITY_LEVELS],
    },
    priority: {
      type: "string",
      enum: [...AI_PRIORITY_LEVELS],
    },
    summary: { type: "string" },
    recommendedAction: { type: "string" },
    reason: { type: "string" },
  },
  required: [
    "category",
    "severity",
    "priority",
    "summary",
    "recommendedAction",
    "reason",
  ],
  additionalProperties: false,
};

let _localModel: ReturnType<typeof getGenerativeModel> | null = null;

function getChromeLanguageModel(): ChromeLanguageModelAPI | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { LanguageModel?: ChromeLanguageModelAPI })
    .LanguageModel;
}

function getLocalModel() {
  if (_localModel) return _localModel;

  const ai = getAI(app, { backend: new GoogleAIBackend() });

  _localModel = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      createOptions: LANGUAGE_MODEL_OPTIONS,
      promptOptions: {
        responseConstraint: onDeviceResponseConstraint,
      },
    },
  });

  return _localModel;
}

/**
 * Checks whether Chrome's on-device LanguageModel Prompt API is available.
 * Returns:
 *  - "available": model assets are on-device (works offline)
 *  - "downloadable": browser supports it, but model assets must be downloaded first
 *  - "downloading": model assets are currently downloading
 *  - "unavailable": hardware/browser policy does not support on-device model
 *  - "unsupported": browser lacks the Prompt API (`window.LanguageModel`)
 */
export async function getOnDeviceAvailability(): Promise<OnDeviceAvailability> {
  const languageModel = getChromeLanguageModel();
  if (!languageModel || typeof languageModel.availability !== "function") {
    return "unsupported";
  }

  try {
    const status = await languageModel.availability(LANGUAGE_MODEL_OPTIONS);
    if (
      status === "available" ||
      status === "downloadable" ||
      status === "downloading" ||
      status === "unavailable"
    ) {
      return status;
    }
    return status === "readily"
      ? "available"
      : status === "after-download"
        ? "downloadable"
        : "unavailable";
  } catch {
    return "unavailable";
  }
}

/**
 * Triggers downloading/initializing the on-device Gemini Nano model via Chrome's
 * Prompt API and reports download progress (0–100%).
 */
export async function prepareLocalModel(
  onProgress?: (percent: number) => void
): Promise<OnDeviceAvailability> {
  const languageModel = getChromeLanguageModel();
  if (!languageModel || typeof languageModel.create !== "function") {
    throw new Error(
      "On-device AI is not supported in this browser. Use Chrome 138+ with Prompt API enabled."
    );
  }

  const session = await languageModel.create({
    ...LANGUAGE_MODEL_OPTIONS,
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        if (onProgress && event.total > 0) {
          const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
          onProgress(pct);
        } else if (onProgress && event.loaded <= 1) {
          // Some Chrome versions report normalized 0..1 progress in `loaded`
          onProgress(Math.min(100, Math.round(event.loaded * 100)));
        }
      });
    },
  });

  session?.destroy?.();
  return getOnDeviceAvailability();
}

function normalizeEnumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback?: T
): T {
  if (typeof value === "string") {
    const match = allowed.find(
      (item) => item.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) return match;
  }
  if (fallback !== undefined) return fallback;
  throw new Error(
    `Invalid value "${String(value)}". Expected one of: ${allowed.join(", ")}.`
  );
}

function normalizePriority(value: unknown): string {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    const direct = AI_PRIORITY_LEVELS.find(
      (p) => p.toLowerCase() === trimmed
    );
    if (direct) return direct;
    if (trimmed === "p1") return "Urgent";
    if (trimmed === "p2") return "High";
    if (trimmed === "p3" || trimmed === "p4") return "Normal";
  }
  return "Normal";
}

function parseLocalAnalysis(rawText: string): AIAnalysis {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch (err) {
    throw new Error(
      `Local model returned non-JSON output: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Local model response JSON must be an object.");
  }

  const summary =
    typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const recommendedAction =
    typeof parsed.recommendedAction === "string"
      ? parsed.recommendedAction.trim()
      : "";

  if (!summary) {
    throw new Error('Missing or empty "summary" in local AI JSON response.');
  }
  if (!recommendedAction) {
    throw new Error(
      'Missing or empty "recommendedAction" in local AI JSON response.'
    );
  }

  const reason =
    typeof parsed.reason === "string" && parsed.reason.trim()
      ? parsed.reason.trim()
      : "Triaged locally on-device from the submitted report text.";

  return {
    category: normalizeEnumValue(
      parsed.category,
      AI_ANALYSIS_CATEGORIES,
      "Other"
    ),
    severity: normalizeEnumValue(parsed.severity, AI_SEVERITY_LEVELS, "Medium"),
    priority: normalizePriority(parsed.priority),
    summary,
    recommendedAction,
    reason,
  };
}

function buildLocalPrompt(report: ReportAnalysisInput): string {
  const basePrompt = buildReportAnalysisPrompt(report);
  return [
    "You are the CIVICLENS AI local triage assistant. Return ONLY valid JSON matching:",
    `{`,
    `  "category": ${AI_ANALYSIS_CATEGORIES.map((c) => `"${c}"`).join(" | ")},`,
    `  "severity": ${AI_SEVERITY_LEVELS.map((s) => `"${s}"`).join(" | ")},`,
    `  "priority": ${AI_PRIORITY_LEVELS.map((p) => `"${p}"`).join(" | ")},`,
    `  "summary": "concise 1-2 sentence neutral summary",`,
    `  "recommendedAction": "practical next step for maintenance or safety team",`,
    `  "reason": "brief justification based only on stated facts"`,
    `}`,
    "",
    basePrompt,
  ].join("\n");
}

/**
 * Analyzes a civic report strictly on-device using Chrome's Prompt API via
 * Firebase AI Logic (`InferenceMode.ONLY_ON_DEVICE`).
 *
 * Never sends report contents to Gemini Cloud.
 */
export async function analyzeReportLocally(
  report: ReportAnalysisInput
): Promise<AIResult> {
  const title = report.title?.trim() ?? "";
  const description = report.description?.trim() ?? "";

  if (title.length < 3 && description.length < 10) {
    throw new Error(
      "Report must have at least a short title or a description before it can be analyzed."
    );
  }

  const availability = await getOnDeviceAvailability();
  if (availability === "unsupported") {
    throw new Error(
      "Local AI is not supported in this browser. Switch to Cloud AI or use Chrome with Built-in AI enabled."
    );
  }
  if (availability === "unavailable") {
    throw new Error(
      "On-device AI model is unavailable on this device. Switch to Cloud AI."
    );
  }
  if (availability === "downloadable" || availability === "downloading") {
    throw new Error(
      "On-device model assets are not ready yet. Click 'Prepare Local Model' to download them first."
    );
  }

  const model = getLocalModel();
  const prompt = buildLocalPrompt(report);

  let response: Awaited<ReturnType<typeof model.generateContent>>;
  try {
    response = await model.generateContent(prompt);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "On-device inference failed.";
    throw new Error(`Local AI inference failed: ${message}`);
  }

  // Verify inference actually ran on-device
  const sdkSource = (
    response as unknown as {
      inferenceSource?: string;
      response?: { inferenceSource?: string };
    }
  );
  const actualSource =
    sdkSource.response?.inferenceSource ?? sdkSource.inferenceSource;

  if (actualSource && actualSource !== InferenceSource.ON_DEVICE) {
    throw new Error(
      `Expected ON_DEVICE inference, but SDK reported "${actualSource}".`
    );
  }

  const rawText = response.response.text();
  const analysis = parseLocalAnalysis(rawText);

  return {
    analysis,
    inferenceSource: "ON_DEVICE",
  };
}
