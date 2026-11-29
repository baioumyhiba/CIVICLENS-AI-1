export {
  AI_ANALYSIS_CATEGORIES,
  AI_SEVERITY_LEVELS,
  AI_PRIORITY_LEVELS,
  type AICategory,
  type AISeverity,
  type AIPriority,
  type AIInferenceSource,
  type AIAnalysis,
  type AIResult,
  type ReportAnalysisInput,
  type StoredAIAnalysis,
} from "@/types/ai";

export type OnDeviceAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";

export interface LocalModelProgress {
  loaded: number;
  total: number;
  percent: number;
}
