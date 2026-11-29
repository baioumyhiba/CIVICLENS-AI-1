/**
 * CIVICLENS AI — Unified Hybrid Analysis Panel
 *
 * Presents two independent AI inference modes behind one consistent interface:
 *  - ON_DEVICE (Local AI): Chrome built-in Gemini Nano via `localAI.ts`
 *  - IN_CLOUD  (Cloud AI): Firebase AI Logic + Gemini (`gemini-3.5-flash-lite`) via `cloudAI.ts`
 *
 * Both services return compatible `AIResult` structures and share the same
 * result presentation, Firestore persistence, and CivicLens AI design system.
 */

import { useEffect, useState } from "react";
import {
  Brain,
  Sparkles,
  RefreshCw,
  Save,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Laptop,
  ShieldCheck,
  WifiOff,
  Download,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  analyzeReportWithCloud,
  saveAIAnalysisToFirestore,
} from "@/lib/ai/cloudAI";
import {
  analyzeReportLocally,
  getOnDeviceAvailability,
  prepareLocalModel,
  LOCAL_MODEL_LABEL,
} from "@/lib/ai/localAI";
import type {
  AIInferenceSource,
  AIResult,
  ReportAnalysisInput,
  StoredAIAnalysis,
  AISeverity,
  AIPriority,
  OnDeviceAvailability,
} from "@/lib/ai/aiTypes";
import { isFirebaseConfigured } from "@/lib/firebase";
import { cn } from "@/lib/utils";

interface HybridAnalysisPanelProps {
  report: ReportAnalysisInput;
  /** If provided, enables the "Save to Report" button */
  issueId?: string;
  /** Pre-load a previously saved analysis (skips initial "Ready" state) */
  existingAnalysis?: StoredAIAnalysis;
  className?: string;
}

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
          "whitespace-pre-line text-sm leading-relaxed text-foreground",
          mono && "font-mono text-xs"
        )}
      >
        {value}
      </p>
    </div>
  );
}

type PanelState = "initial" | "loading" | "success" | "error";

export function HybridAnalysisPanel({
  report,
  issueId,
  existingAnalysis,
  className,
}: HybridAnalysisPanelProps) {
  const [selectedMode, setSelectedMode] = useState<AIInferenceSource>(
    existingAnalysis?.inferenceSource ?? "IN_CLOUD"
  );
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
  const [reasonExpanded, setReasonExpanded] = useState(true);

  // Local AI model state
  const [localStatus, setLocalStatus] = useState<OnDeviceAvailability | "checking">("checking");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [isPreparingLocal, setIsPreparingLocal] = useState(false);

  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    let active = true;
    getOnDeviceAvailability().then((status) => {
      if (active) setLocalStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const hasEnoughContent =
    (report.title?.trim().length ?? 0) >= 3 ||
    (report.description?.trim().length ?? 0) >= 10;

  const handleModeSwitch = (mode: AIInferenceSource) => {
    if (panelState === "loading") return;
    setSelectedMode(mode);
    setErrorMessage("");
    if (panelState === "error") {
      setPanelState("initial");
    }
  };

  const handlePrepareLocalModel = async () => {
    setIsPreparingLocal(true);
    setDownloadProgress(0);
    setErrorMessage("");

    try {
      const updatedStatus = await prepareLocalModel((pct) => {
        setDownloadProgress(pct);
      });
      setLocalStatus(updatedStatus);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to download on-device model.";
      setErrorMessage(message);
      setPanelState("error");
    } finally {
      setIsPreparingLocal(false);
      setDownloadProgress(null);
    }
  };

  const handleAnalyze = async () => {
    setPanelState("loading");
    setErrorMessage("");
    setResult(null);
    setIsSaved(false);

    try {
      const aiResult =
        selectedMode === "ON_DEVICE"
          ? await analyzeReportLocally(report)
          : await analyzeReportWithCloud(report);
      setResult(aiResult);
      setPanelState("success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMessage(message);
      setPanelState("error");
    }
  };

  const handleSave = async () => {
    if (!result || !issueId) return;
    setIsSaving(true);
    try {
      await saveAIAnalysisToFirestore(issueId, result);
      setIsSaved(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save analysis."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const localReady = localStatus === "available";
  const localDownloadable =
    localStatus === "downloadable" || localStatus === "downloading";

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
          Hybrid AI Analysis
          <Badge
            variant="outline"
            className="ml-auto border-accent/40 bg-accent/10 font-mono text-[11px] font-medium text-accent"
          >
            {selectedMode === "ON_DEVICE" ? (
              <>
                <Laptop className="mr-1 h-3 w-3" />
                ON_DEVICE
              </>
            ) : (
              <>
                <Cloud className="mr-1 h-3 w-3" />
                IN_CLOUD
              </>
            )}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* ── MODE SELECTOR ── */}
        <div
          className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-1"
          role="tablist"
          aria-label="AI Inference Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedMode === "ON_DEVICE"}
            disabled={panelState === "loading"}
            onClick={() => handleModeSwitch("ON_DEVICE")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-all",
              selectedMode === "ON_DEVICE"
                ? "bg-card text-foreground shadow-sm ring-1 ring-accent/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Laptop className="h-3.5 w-3.5 text-accent" />
            <span>Local AI</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedMode === "IN_CLOUD"}
            disabled={panelState === "loading"}
            onClick={() => handleModeSwitch("IN_CLOUD")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-all",
              selectedMode === "IN_CLOUD"
                ? "bg-card text-foreground shadow-sm ring-1 ring-accent/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Cloud className="h-3.5 w-3.5 text-accent" />
            <span>Cloud AI</span>
          </button>
        </div>

        {/* ── MODE INFO CARD ── */}
        {selectedMode === "ON_DEVICE" ? (
          <div className="space-y-2 rounded-lg border border-border/80 bg-card/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                {LOCAL_MODEL_LABEL}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-medium",
                  localReady
                    ? "border-status-resolved/40 bg-status-resolved/15 text-status-resolved"
                    : localDownloadable
                      ? "border-status-assigned/40 bg-status-assigned/15 text-status-assigned"
                      : "border-border bg-muted text-muted-foreground"
                )}
              >
                {localStatus === "checking" && "Checking…"}
                {localStatus === "available" && "Ready"}
                {localStatus === "downloadable" && "Download Required"}
                {localStatus === "downloading" && "Downloading…"}
                {localStatus === "unavailable" && "Unavailable"}
                {localStatus === "unsupported" && "Unsupported"}
              </Badge>
            </div>

            <div className="flex items-start gap-1.5 text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-accent" />
              <span>
                Private on-device inference — report contents are never sent to
                Gemini Cloud.
              </span>
            </div>

            {localReady ? (
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-status-resolved">
                <WifiOff className="h-3 w-3 flex-shrink-0" />
                <span>Offline inference supported (model cached locally)</span>
              </div>
            ) : (
              <div className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                <Info className="mt-0.5 h-3 w-3 flex-shrink-0" />
                <span>
                  {localDownloadable
                    ? "Requires network once to download Chrome's on-device model assets."
                    : "Requires Chrome 138+ with Built-in AI Prompt API enabled."}
                </span>
              </div>
            )}

            {(isPreparingLocal || downloadProgress !== null) && (
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Downloading local model assets…</span>
                  <span className="font-mono">{downloadProgress ?? 0}%</span>
                </div>
                <Progress value={downloadProgress ?? 0} className="h-1.5" />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2 rounded-lg border border-border/80 bg-card/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                Firebase AI Logic · Gemini
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-medium",
                  firebaseReady
                    ? "border-status-resolved/40 bg-status-resolved/15 text-status-resolved"
                    : "border-destructive/40 bg-destructive/15 text-destructive"
                )}
              >
                {firebaseReady ? "Firebase Connected" : "Not Configured"}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Model:{" "}
              <code className="font-mono text-foreground">
                gemini-3.5-flash-lite
              </code>{" "}
              · Protected by Firebase App Check.
            </p>
          </div>
        )}

        {/* ── INITIAL STATE ── */}
        {panelState === "initial" && (
          <div className="space-y-3">
            {!hasEnoughContent && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                <span>
                  Add a title or description to this report before running
                  analysis.
                </span>
              </div>
            )}

            {selectedMode === "ON_DEVICE" && localDownloadable ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrepareLocalModel}
                disabled={isPreparingLocal}
                className="w-full gap-2"
              >
                <Download className="h-3.5 w-3.5" />
                {isPreparingLocal
                  ? "Downloading Local Model…"
                  : "Prepare Local Model"}
              </Button>
            ) : (
              <Button
                variant="accent"
                size="sm"
                onClick={handleAnalyze}
                disabled={
                  !hasEnoughContent ||
                  (selectedMode === "ON_DEVICE" && !localReady)
                }
                className="w-full gap-2"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {selectedMode === "ON_DEVICE"
                  ? "Analyze Locally (On-Device)"
                  : "Analyze with Cloud AI"}
              </Button>
            )}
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
              {selectedMode === "ON_DEVICE"
                ? "Analyzing locally on-device…"
                : "Analyzing with Cloud AI…"}
            </p>
            <p className="text-center text-xs text-muted-foreground">
              {selectedMode === "ON_DEVICE"
                ? "Running Gemini Nano in browser (no cloud request)"
                : "Sending report to Firebase AI Logic (Gemini)"}
            </p>
          </div>
        )}

        {/* ── SUCCESS STATE ── */}
        {panelState === "success" && result && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg border border-accent/25 bg-accent/8 px-3 py-2">
              <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-accent" />
              <p className="text-xs text-muted-foreground">
                Analysis performed{" "}
                <span className="font-semibold text-foreground">
                  {result.inferenceSource === "ON_DEVICE"
                    ? "On-Device (Local AI)"
                    : "In-Cloud (Gemini)"}
                </span>{" "}
                ·{" "}
                <span className="font-mono text-[11px]">
                  {result.inferenceSource}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="border-accent/30 bg-accent/10 text-xs text-accent"
              >
                {result.analysis.category}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  severityClass(result.analysis.severity as AISeverity)
                )}
              >
                {result.analysis.severity} Severity
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  priorityClass(result.analysis.priority as AIPriority)
                )}
              >
                {result.analysis.priority} Priority
              </Badge>
            </div>

            <AnalysisField label="Summary" value={result.analysis.summary} />

            <AnalysisField
              label="Recommended Action"
              value={result.analysis.recommendedAction}
            />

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

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAnalyze}
                disabled={selectedMode === "ON_DEVICE" && !localReady}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="h-3 w-3" />
                Re-analyze ({selectedMode === "ON_DEVICE" ? "Local" : "Cloud"})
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
                  {selectedMode === "ON_DEVICE"
                    ? "Local AI failed"
                    : "Cloud AI failed"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {errorMessage || "An unexpected error occurred. Please retry."}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAnalyze}
                disabled={selectedMode === "ON_DEVICE" && !localReady}
                className="flex-1 gap-2"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
              {selectedMode === "ON_DEVICE" && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleModeSwitch("IN_CLOUD")}
                  className="gap-1.5"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  Use Cloud AI
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
