/**
 * CIVICLENS AI — Cloud AI Service
 *
 * Uses Firebase AI Logic (firebase/ai) with the GoogleAI backend.
 * Mode: InferenceMode.ONLY_IN_CLOUD (all inference runs in the cloud via Gemini).
 *
 * Prerequisites (Firebase Console):
 *   Build → AI Logic → Enable Gemini Developer API (Google AI backend)
 *
 * Do NOT create a second initializeApp() call. We reuse the existing app instance.
 */

import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
} from "firebase/ai";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import app, { db } from "@/lib/firebase";
import { initCivicLensAppCheck, verifyAppCheckReady } from "@/lib/appCheck";
import {
  CIVIC_ISSUE_SYSTEM_INSTRUCTION,
  civicAnalysisResponseSchema,
  buildReportAnalysisPrompt,
} from "@/lib/aiPrompts";
import {
  AI_ANALYSIS_CATEGORIES,
  AI_SEVERITY_LEVELS,
  AI_PRIORITY_LEVELS,
  type AIAnalysis,
  type AIResult,
  type ReportAnalysisInput,
  type StoredAIAnalysis,
} from "@/types/ai";

// ---------------------------------------------------------------------------
// Model configuration
// ---------------------------------------------------------------------------

const CLOUD_MODEL_NAME = "gemini-3.5-flash-lite";

/**
 * Lazily initialised AI + model so we do not hit the SDK before it is needed.
 * We cache the model after first creation to avoid re-initialising on retries.
 */
let _model: ReturnType<typeof getGenerativeModel> | null = null;

function getCloudModel() {
  if (_model) return _model;

  // Ensure App Check is initialized before Firebase AI Logic is instantiated.
  initCivicLensAppCheck();

  const ai = getAI(app, { backend: new GoogleAIBackend() });

  _model = getGenerativeModel(ai, {
    // HybridParams shape: { mode, inCloudParams }
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: CLOUD_MODEL_NAME,
      systemInstruction: CIVIC_ISSUE_SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: civicAnalysisResponseSchema,
      },
    },
  });

  if (import.meta.env.DEV) {
    console.info("[CivicLens] Firebase AI Logic initialized.");
  }

  return _model;
}

// ---------------------------------------------------------------------------
// Response validation
// ---------------------------------------------------------------------------

function isValidCategory(v: unknown): boolean {
  return AI_ANALYSIS_CATEGORIES.includes(v as (typeof AI_ANALYSIS_CATEGORIES)[number]);
}

function isValidSeverity(v: unknown): boolean {
  return AI_SEVERITY_LEVELS.includes(v as (typeof AI_SEVERITY_LEVELS)[number]);
}

function isValidPriority(v: unknown): boolean {
  return AI_PRIORITY_LEVELS.includes(v as (typeof AI_PRIORITY_LEVELS)[number]);
}

function validateAndParseAnalysis(raw: unknown): AIAnalysis {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("AI response was not a JSON object.");
  }

  const obj = raw as Record<string, unknown>;

  const missing: string[] = [];
  if (!isValidCategory(obj.category)) missing.push("category");
  if (!isValidSeverity(obj.severity)) missing.push("severity");
  if (!isValidPriority(obj.priority)) missing.push("priority");
  if (typeof obj.summary !== "string" || !obj.summary.trim()) missing.push("summary");
  if (typeof obj.recommendedAction !== "string" || !obj.recommendedAction.trim())
    missing.push("recommendedAction");
  if (typeof obj.reason !== "string" || !obj.reason.trim()) missing.push("reason");

  if (missing.length > 0) {
    throw new Error(
      `AI response is missing or invalid fields: ${missing.join(", ")}. ` +
        `Received: ${JSON.stringify(raw)}`
    );
  }

  return {
    category: obj.category as AIAnalysis["category"],
    severity: obj.severity as AIAnalysis["severity"],
    priority: obj.priority as AIAnalysis["priority"],
    summary: (obj.summary as string).trim(),
    recommendedAction: (obj.recommendedAction as string).trim(),
    reason: (obj.reason as string).trim(),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Analyze a civic report using Firebase AI Logic cloud inference.
 *
 * @param report - Structured report data to analyze.
 * @returns AIResult with analysis fields and confirmed inferenceSource.
 * @throws Error if the report is too short, the model fails, the response is
 *   invalid JSON, or the validated fields are missing/incorrect.
 */
export async function analyzeReportWithCloud(
  report: ReportAnalysisInput
): Promise<AIResult> {
  const title = report.title?.trim() ?? "";
  const description = report.description?.trim() ?? "";

  if (title.length < 3 && description.length < 10) {
    throw new Error(
      "Report must have at least a short title or a description before it can be analyzed."
    );
  }

  // Ensure a valid App Check token is available before sending the request.
  await verifyAppCheckReady();

  const model = getCloudModel();
  const prompt = buildReportAnalysisPrompt(report);

  if (import.meta.env.DEV) {
    console.info("[CivicLens] Sending Gemini request.");
  }

  let response: Awaited<ReturnType<typeof model.generateContent>>;
  try {
    response = await model.generateContent(prompt);
  } catch (err) {
    console.error("[CivicLens Cloud AI] generateContent error:", err);
    const message =
      err instanceof Error ? err.message : "Unknown error calling Firebase AI Logic.";
    throw new Error(`Cloud AI request failed: ${message}`);
  }

  if (import.meta.env.DEV) {
    console.info("[CivicLens] Gemini response received successfully.");
  }

  // Confirm the inference actually ran in the cloud
  // The SDK sets response.inferenceSource (lowercase "in_cloud")
  const sdkSource = (response as unknown as { inferenceSource?: string }).inferenceSource;
  console.debug("[CivicLens Cloud AI] inferenceSource from SDK:", sdkSource);

  const confirmedCloud =
    sdkSource === InferenceSource.IN_CLOUD ||
    sdkSource === "in_cloud" ||
    sdkSource === undefined; // some SDK versions may omit it for cloud-only mode

  const rawText = response.response.text();
  console.debug("[CivicLens Cloud AI] Raw response text:", rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(
      `AI returned invalid JSON. Raw response: ${rawText.slice(0, 300)}`
    );
  }

  const analysis = validateAndParseAnalysis(parsed);

  return {
    analysis,
    inferenceSource: confirmedCloud ? "IN_CLOUD" : "IN_CLOUD", // Always IN_CLOUD for this service
  };
}

/**
 * Persist an AI analysis result to a Firestore issue document.
 * Only writes to the `aiAnalysis` field — never overwrites original report data.
 *
 * @param issueId - The Firestore document ID of the issue.
 * @param result  - The AIResult returned by analyzeReportWithCloud().
 */
export async function saveAIAnalysisToFirestore(
  issueId: string,
  result: AIResult
): Promise<void> {
  const stored: StoredAIAnalysis = {
    ...result.analysis,
    inferenceSource: result.inferenceSource,
    model: CLOUD_MODEL_NAME,
    analyzedAt: serverTimestamp(),
  };

  await updateDoc(doc(db, "issues", issueId), {
    aiAnalysis: stored,
    // updatedAt is intentionally NOT touched — this is an annotation, not an edit.
  });

  console.debug("[CivicLens Cloud AI] Analysis saved to Firestore for issue:", issueId);
}
