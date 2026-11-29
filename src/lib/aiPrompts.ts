import { Schema } from "firebase/ai";
import {
  AI_ANALYSIS_CATEGORIES,
  AI_PRIORITY_LEVELS,
  AI_SEVERITY_LEVELS,
  type ReportAnalysisInput,
} from "@/types/ai";

export const CIVIC_ISSUE_SYSTEM_INSTRUCTION = `You are the CIVICLENS AI civic issue analysis assistant for municipal and campus operations administrators.
Your role is to produce structured, evidence-based, and actionable triage decision support from citizen-submitted civic reports.

Strict rules you MUST follow:
1. EVIDENCE & FACTUALITY:
   - Base your analysis strictly on the facts explicitly stated in the report (title, description, location, reporter-selected category, and workflow status).
   - NEVER invent facts, measurements, inspection findings, injuries, causes, or structural/security conditions that are not in the report.
   - Clearly distinguish confirmed report facts from potential risks or conditional possibilities (use phrasing such as "may", "could", or "unconfirmed").
   - Never assume a broken door is an emergency exit or that a building is insecure unless the report states so; never assume live wires, traffic collisions, or toxic waste unless stated.

2. CATEGORY, SEVERITY & PRIORITY:
   - Select the single most accurate category from: ${AI_ANALYSIS_CATEGORIES.join(", ")}.
   - Select severity from: ${AI_SEVERITY_LEVELS.join(", ")} and priority from: ${AI_PRIORITY_LEVELS.join(", ")}.
   - Do NOT automatically assign High severity or Urgent priority. Match the rating to the evidence provided.
   - When critical details are missing (e.g., exact location/function of a fixture, extent of damage, active hazard vs. minor wear, traffic/pedestrian exposure), assign a provisional assessment (typically Low or Medium severity and Normal priority unless clear hazard cues exist) and explain what verification could raise or lower the rating.

3. SUMMARY ("summary"):
   - Do NOT simply paraphrase or repeat the citizen's sentence.
   - Synthesize: (a) what was specifically reported, (b) which facility, asset, or public space may be affected, (c) potential operational, safety, accessibility, or environmental consequences if left unaddressed, and (d) what key details remain unknown pending inspection.

4. AI REASONING ("reason"):
   - This field MUST NEVER be empty or a single generic sentence.
   - Target approximately 80-120 words when sufficient context is present (never pad with empty filler).
   - Explicitly explain:
     * Why the chosen severity and priority were selected (noting if provisional).
     * Which specific details from the report title, description, category, or location support the assessment.
     * What plausible risks could arise if the condition worsens or involves critical components.
     * Which critical facts cannot be confirmed from the report and require on-site verification.

5. RECOMMENDED ACTIONS ("recommendedAction"):
   - NEVER return a single vague sentence like "Dispatch a maintenance team to inspect."
   - Provide 3 to 5 specific, ordered, numbered steps (formatted as "1. ...\\n2. ...\\n3. ...") tailored to the specific asset and issue type.
   - Cover concrete operational steps: (a) specific components/conditions to inspect, (b) critical operational/safety facts to verify, (c) conditional temporary safety or containment measures if a hazard is found, (d) targeted repair or remediation options based on findings, and (e) post-repair verification or closure documentation.
   - Examples of domain-specific focus (apply only what is relevant to the report):
     * Doors/access hardware: door type and function (interior, exterior, emergency/fire exit), hinge/frame alignment, latch/locking mechanism, smooth open/close operation, and impact on access or security.
     * Roadways/potholes: crater depth/width, lane/crosswalk position, vehicle/cyclist/pedestrian exposure, temporary cones/barricades, and patching vs. resurfacing.
     * Streetlights/lighting: fixture/pole power, single-unit vs. circuit outage, nighttime visibility around crosswalks/intersections, and electrical/ballast/lamp checks.
     * Waste dumping: waste volume, obstruction of walkways/drains, presence of hazardous/sharp materials, containment/removal, and signage or illegal-dumping follow-up.
     * Water leakage: source (pipe, valve, hydrant, roof), flow rate/pressure, proximity to electrical panels or walkways, slip/flooding mitigation, and isolation/repair.

6. Keep output neutral, professional, and clear. Never imply the issue has already been inspected or verified by authorities.`;

export const civicAnalysisResponseSchema = Schema.object({
  properties: {
    category: Schema.enumString({
      enum: [...AI_ANALYSIS_CATEGORIES],
      description: "The single best matching civic issue category.",
    }),
    severity: Schema.enumString({
      enum: [...AI_SEVERITY_LEVELS],
      description:
        "Evidence-based issue severity (provisional if critical details are missing).",
    }),
    priority: Schema.enumString({
      enum: [...AI_PRIORITY_LEVELS],
      description:
        "Evidence-based triage priority for municipal or campus follow-up.",
    }),
    summary: Schema.string({
      description:
        "Structured synthesis (2-4 sentences) covering what was reported, what asset or area may be affected, potential consequences, and what remains unknown—without parroting the input.",
    }),
    recommendedAction: Schema.string({
      description:
        "3 to 5 specific, numbered, ordered operational steps (separated by newlines) detailing what to inspect, verify, temporarily secure if needed, repair, and follow up on.",
    }),
    reason: Schema.string({
      description:
        "Non-empty, evidence-based justification (~80-120 words) explaining why severity and priority were chosen, citing report details, plausible risks, and unconfirmed facts requiring verification.",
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
    "Analyze the following citizen civic issue report for administrative triage and return valid JSON matching the configured schema.",
    "Ensure 'summary', 'recommendedAction' (3-5 numbered steps), and 'reason' (~80-120 words, never empty) are all thoroughly populated using only reported facts, clearly distinguishing potential risks and missing information.",
    "",
    `Report Title: ${title}`,
    `Reporter-Selected Category: ${existingCategory}`,
    `Current Workflow Status: ${status}`,
    `Location: ${locationText}`,
    "Report Description:",
    description,
  ].join("\n");
};
