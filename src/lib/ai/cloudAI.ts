/**
 * CIVICLENS AI — Cloud AI Service Wrapper
 *
 * Re-exports the authoritative Cloud AI implementation from `@/lib/cloudAI`
 * without duplicating Firebase initialization, App Check, prompts, or Gemini config.
 */

export {
  analyzeReportWithCloud,
  saveAIAnalysisToFirestore,
} from "@/lib/cloudAI";
