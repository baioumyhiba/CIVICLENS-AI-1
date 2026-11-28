import type { Location } from "./issue";

export const AI_ANALYSIS_CATEGORIES = [
  "Road Damage",
  "Waste Management",
  "Water Leakage",
  "Public Lighting",
  "Infrastructure",
  "Public Safety",
  "Other",
] as const;

export type AICategory = (typeof AI_ANALYSIS_CATEGORIES)[number];

export const AI_SEVERITY_LEVELS = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const;

export type AISeverity = (typeof AI_SEVERITY_LEVELS)[number];

export const AI_PRIORITY_LEVELS = ["Normal", "High", "Urgent"] as const;

export type AIPriority = (typeof AI_PRIORITY_LEVELS)[number];

export type AIInferenceSource = "ON_DEVICE" | "IN_CLOUD";

export interface AIAnalysis {
  category: string;
  severity: string;
  priority: string;
  summary: string;
  recommendedAction: string;
  reason: string;
}

export interface AIResult {
  analysis: AIAnalysis;
  inferenceSource: AIInferenceSource;
}

export interface ReportAnalysisInput {
  id?: string;
  title: string;
  description: string;
  category?: string;
  status?: string;
  location?: Location | null;
}

export interface StoredAIAnalysis extends AIAnalysis {
  inferenceSource: AIInferenceSource;
  model?: string;
  analyzedAt: Date | unknown;
}
