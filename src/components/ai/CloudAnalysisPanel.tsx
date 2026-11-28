/**
 * CIVICLENS AI — Cloud Analysis Panel
 *
 * A self-contained UI panel that:
 *  - Shows a "Ready to Analyze" state with a trigger button
 *  - Streams loading state while calling Firebase AI Logic
 *  - Displays the structured AI analysis result with severity/priority badges
 *  - Optionally persists the result to Firestore (when `issueId` is provided)
 *  - Handles errors gracefully with a Retry button
 *
 * This component depends on the CIVICLENS AI design system (deep navy/teal
 * tailwind classes) and the existing shadcn/ui component library.
 */

import { useState } from "react";
import {
  Brain,
  Sparkles,
  RefreshCw,
  Save,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { analyzeReportWithCloud, saveAIAnalysisToFirestore } from "@/lib/cloudAI";
import type {
  AIResult,
  ReportAnalysisInput,
  StoredAIAnalysis,
  AISeverity,
  AIPriority,
} from "@/types/ai";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CloudAnalysisPanelProps {
  report: ReportAnalysisInput;
  /** If provided, enables the "Save to Report" button */
  issueId?: string;
  /** Pre-load a previously saved analysis (skips initial "Ready" state) */
  existingAnalysis?: StoredAIAnalysis;
  className?: string;
}

// ---------------------------------------------------------------------------
// Badge colour helpers
// ---------------------------------------------------------------------------

function severityClass(severity: string): string {
  const map: Record<string, string> = {
    Low: "border-status-resolved/40 bg-status-resolved/15 text-status-resolved",
    Medium: "border-status-assigned/40 bg-status-assigned/15 text-status-assigned",
    High: "border-category-safety/40 bg-category-safety/15 text-category-safety",
    Critical: "border-destructive/40 bg-destructive/15 text-destructive",
  };
  return map[severity] ?? "border-border bg-muted text-foreground";
}

function priorityClass(priority: string): string {
  const map: Record<string, string> = {
    Normal: "border-border bg-muted text-muted-foreground",
    High: "border-status-assigned/40 bg-status-assigned/15 text-status-assigned",
    Urgent: "border-destructive/40 bg-destructive/15 text-destructive",
  };
  return map[priority] ?? "border-border bg-muted text-foreground";
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function AnalysisField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "text-sm leading-relaxed text-foreground",
          mono && "font-mono text-xs"
        )}
      >
        {value}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type PanelState = "initial" | "loading" | "success" | "error";

export function CloudAnalysisPanel({
  report,
  issueId,
  existingAnalysis,
  className,
}: CloudAnalysisPanelProps) {
  const [panelState, setPanelState] = useState<PanelState>(
    existingAnalysis ? "success" : "initial"
  );
  const [result, setResult] = useState<AIResult | null>(
    existingAnalysis
      ? {
          analysis: existingAnalysis,
          inferenceSource: existingAnalysis.inferenceSource ?? "IN_CLOUD",
        }
      : null
  );
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(Boolean(existingAnalysis));
  const [reasonExpanded, setReasonExpanded] = useState(false);

  const hasEnoughContent =
    (report.title?.trim().length ?? 0) >= 3 ||
    (report.description?.trim().length ?? 0) >= 10;

  const handleAnalyze = async () => {
    setPanelState("loading");
    setErrorMessage("");
    setResult(null);
    setIsSaved(false);

    try {
      const aiResult = await analyzeReportWithCloud(report);
      setResult(aiResult);
      setPanelState("success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMessage(message);
      setPanelState("error");
      console.error("[CloudAnalysisPanel] Analysis failed:", err);
    }
  };

  const handleSave = async () => {
    if (!result || !issueId) return;
    setIsSaving(true);
    try {
      await saveAIAnalysisToFirestore(issueId, result);
      setIsSaved(true);
    } catch (err) {
      console.error("[CloudAnalysisPanel] Save failed:", err);
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save analysis."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card
      className={cn(
        "border-accent/30 bg-gradient-to-b from-secondary/30 to-transparent shadow-sm",
        className
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Brain className="h-4 w-4 text-accent" />
          AI Analysis
          <Badge
            variant="outline"
            className="ml-auto border-accent/40 bg-accent/10 text-xs font-medium text-accent"
          >
            <Cloud className="mr-1 h-3 w-3" />
            Cloud AI
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* ── INITIAL STATE ── */}
        {panelState === "initial" && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Run an instant AI triage on this report using{" "}
              <span className="font-semibold text-foreground">
                Firebase AI Logic + Gemini
              </span>
              . The model will classify severity, suggest a priority level, and
              recommend next steps for the responsible service.
            </p>
            {!hasEnoughContent && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                <span>
                  Add a title or description to this report before running
                  analysis.
                </span>
              </div>
            )}
            <Button
              variant="accent"
              size="sm"
              onClick={handleAnalyze}
              disabled={!hasEnoughContent}
              className="w-full gap-2"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Analyze with Cloud AI
            </Button>
          </div>
        )}

        {/* ── LOADING STATE ── */}
        {panelState === "loading" && (
          <div className="flex flex-col items-center gap-3 py-5">
            <div className="relative">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent/20 border-t-accent" />
              <Brain className="absolute inset-0 m-auto h-4 w-4 text-accent" />
            </div>
            <p className="text-center text-sm font-medium text-foreground">
              Analyzing with Cloud AI…
            </p>
            <p className="text-center text-xs text-muted-foreground">
              Sending report to Firebase AI Logic (Gemini)
            </p>
          </div>
        )}

        {/* ── SUCCESS STATE ── */}
        {panelState === "success" && result && (
          <div className="space-y-4">
            {/* Source badge */}
            <div className="flex items-center gap-2 rounded-lg border border-accent/25 bg-accent/8 px-3 py-2">
              <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-accent" />
              <p className="text-xs text-muted-foreground">
                Analysis performed using{" "}
                <span className="font-semibold text-foreground">Cloud AI</span>{" "}
                · Gemini {result.inferenceSource === "IN_CLOUD" ? "✓" : ""}
              </p>
            </div>

            {/* Category + Severity + Priority row */}
            <div className="flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="border-accent/30 bg-accent/10 text-xs text-accent"
              >
                {result.analysis.category}
              </Badge>
              <Badge
                variant="outline"
                className={cn("text-xs", severityClass(result.analysis.severity as AISeverity))}
              >
                {result.analysis.severity} Severity
              </Badge>
              <Badge
                variant="outline"
                className={cn("text-xs", priorityClass(result.analysis.priority as AIPriority))}
              >
                {result.analysis.priority} Priority
              </Badge>
            </div>

            {/* Summary */}
            <AnalysisField label="Summary" value={result.analysis.summary} />

            {/* Recommended Action */}
            <AnalysisField
              label="Recommended Action"
              value={result.analysis.recommendedAction}
            />

            {/* Reason (collapsible) */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setReasonExpanded((v) => !v)}
                className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              >
                <span>AI Reasoning</span>
                {reasonExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
              {reasonExpanded && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {result.analysis.reason}
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAnalyze}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="h-3 w-3" />
                Re-analyze
              </Button>

              {issueId && !isSaved && (
                <Button
                  variant="accent"
                  size="sm"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="gap-1.5 text-xs"
                >
                  {isSaving ? (
                    <>
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save className="h-3 w-3" />
                      Save to Report
                    </>
                  )}
                </Button>
              )}

              {isSaved && (
                <span className="flex items-center gap-1 text-xs font-medium text-status-resolved">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved to report
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── ERROR STATE ── */}
        {panelState === "error" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-destructive">
                  Analysis failed
                </p>
                <p className="text-xs text-muted-foreground">
                  {errorMessage || "An unexpected error occurred. Please retry."}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAnalyze}
              className="w-full gap-2"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Analysis
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
