import { Schema } from "firebase/ai";
import {
  AI_ANALYSIS_CATEGORIES,
  AI_PRIORITY_LEVELS,
  AI_SEVERITY_LEVELS,
  type ReportAnalysisInput,
} from "@/types/ai";

export const CIVIC_ISSUE_SYSTEM_INSTRUCTION = `You are the CIVICLENS AI civic issue analysis assistant.
Your role is to provide structured decision support for public infrastructure and community issue reports.

Rules you must follow strictly:
1. Analyze only the facts explicitly stated in the citizen's report (title, description, location, and any supplied category/status).
2. Select the single most accurate category from: ${AI_ANALYSIS_CATEGORIES.join(", ")}.
3. Estimate severity from: ${AI_SEVERITY_LEVELS.join(", ")} based strictly on the reported evidence and potential immediate impact described.
4. Determine an appropriate triage priority from: ${AI_PRIORITY_LEVELS.join(", ")}.
5. Provide a concise, neutral summary of what was reported without adding unverified claims.
6. Recommend practical next steps for the appropriate municipal or facility service team.
7. Explain your reasoning clearly in the "reason" field.
8. NEVER invent facts, locations, measurements, injuries, causes, or damage that are not present in the report.
9. If the report is brief or lacks critical details (such as exact extent, duration, or hazards), explicitly state in "reason" that the report does not contain enough information for a fuller assessment.
10. NEVER claim or imply that the issue has been verified, inspected, or confirmed by municipal authorities.
11. Keep in mind that your output is decision support only, not an official engineering diagnosis or emergency dispatch service.`;

export const civicAnalysisResponseSchema = Schema.object({
  properties: {
    category: Schema.enumString({
      enum: [...AI_ANALYSIS_CATEGORIES],
      description: "The best matching civic issue category.",
    }),
    severity: Schema.enumString({
      enum: [...AI_SEVERITY_LEVELS],
      description:
        "Estimated issue severity based strictly on provided report details.",
    }),
    priority: Schema.enumString({
      enum: [...AI_PRIORITY_LEVELS],
      description: "Recommended triage priority for municipal follow-up.",
    }),
    summary: Schema.string({
      description:
        "A concise 1-2 sentence factual summary of the submitted issue report.",
    }),
    recommendedAction: Schema.string({
      description:
        "Practical next steps for the relevant municipal or maintenance service.",
    }),
    reason: Schema.string({
      description:
        "Clear justification for the chosen category, severity, and priority, explicitly noting any missing information.",
    }),
  },
});

export const buildReportAnalysisPrompt = (
  report: ReportAnalysisInput
): string => {
  const title = report.title?.trim() || "Not provided";
  const description = report.description?.trim() || "Not provided";
  const existingCategory = report.category?.trim() || "Not specified";
  const status = report.status?.trim() || "New submission";

  let locationText = "Not provided";
  if (report.location) {
    const parts: string[] = [];
    if (report.location.address?.trim()) {
      parts.push(report.location.address.trim());
    }
    if (
      typeof report.location.lat === "number" &&
      typeof report.location.lng === "number"
    ) {
      parts.push(
        `Coordinates: ${report.location.lat.toFixed(5)}, ${report.location.lng.toFixed(5)}`
      );
    }
    if (parts.length > 0) {
      locationText = parts.join(" | ");
    }
  }

  return [
    "Analyze the following citizen civic issue report and return valid JSON matching the configured schema.",
    "",
    `Report Title: ${title}`,
    `Reporter-Selected Category: ${existingCategory}`,
    `Current Workflow Status: ${status}`,
    `Location: ${locationText}`,
    "Report Description:",
    description,
  ].join("\n");
};
