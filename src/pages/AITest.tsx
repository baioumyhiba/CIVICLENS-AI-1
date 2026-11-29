import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Laptop,
  Cloud,
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
} from "lucide-react";
import {
  analyzeReportLocally,
  getOnDeviceAvailability,
  prepareLocalModel,
} from "@/lib/ai/localAI";
import { analyzeReportWithCloud } from "@/lib/ai/cloudAI";
import type {
  AIInferenceSource,
  AIResult,
  OnDeviceAvailability,
} from "@/lib/ai/aiTypes";
import { isFirebaseConfigured } from "@/lib/firebase";

interface TestRunState {
  mode: AIInferenceSource;
  label: string;
  loading: boolean;
  durationMs: number | null;
  result: AIResult | null;
  error: string | null;
}

const SAMPLE_REPORTS = [
  {
    name: "Exposed Wiring (Safety)",
    title: "Sparking electrical panel near Hostel B stairwell",
    description:
      "Water is leaking from the second-floor ceiling directly onto an open junction box by the Hostel B east stairwell. Students noticed sparks and a burning smell this morning.",
    location: "Hostel B, East Stairwell",
  },
  {
    name: "Broken Projector (Academics)",
    title: "Lecture Hall 3 projector flickering and no HDMI signal",
    description:
      "The ceiling-mounted projector in Lecture Hall 3 keeps shutting off after 5 minutes and the podium HDMI port is loose, disrupting morning classes.",
    location: "Academic Block, Lecture Hall 3",
  },
  {
    name: "Overflowing Bins (Cleanliness)",
    title: "Garbage overflowing behind main cafeteria",
    description:
      "Waste bins behind the student cafeteria have not been cleared for three days, causing strong odors and attracting stray animals.",
    location: "Central Cafeteria Rear Courtyard",
  },
];

const SEVERITY_BADGE_CLASS: Record<string, string> = {
  Low: "border-status-resolved/40 bg-status-resolved/15 text-status-resolved",
  Medium: "border-status-assigned/40 bg-status-assigned/15 text-status-assigned",
  High: "border-category-safety/40 bg-category-safety/15 text-category-safety",
  Critical: "border-destructive/40 bg-destructive/15 text-destructive",
};

const AITestPage = () => {
  const [title, setTitle] = useState(SAMPLE_REPORTS[0].title);
  const [description, setDescription] = useState(SAMPLE_REPORTS[0].description);
  const [locationAddress, setLocationAddress] = useState(
    SAMPLE_REPORTS[0].location
  );
  const [onDeviceStatus, setOnDeviceStatus] = useState<
    OnDeviceAvailability | "checking"
  >("checking");
  const [downloadPct, setDownloadPct] = useState<number | null>(null);

  const [runs, setRuns] = useState<Record<AIInferenceSource, TestRunState>>({
    ON_DEVICE: {
      mode: "ON_DEVICE",
      label: "Local AI (ON_DEVICE)",
      loading: false,
      durationMs: null,
      result: null,
      error: null,
    },
    IN_CLOUD: {
      mode: "IN_CLOUD",
      label: "Cloud AI (IN_CLOUD)",
      loading: false,
      durationMs: null,
      result: null,
      error: null,
    },
  });

  useEffect(() => {
    getOnDeviceAvailability().then(setOnDeviceStatus);
  }, []);

  const firebaseReady = isFirebaseConfigured();

  const handlePrepare = async () => {
    setDownloadPct(0);
    try {
      const next = await prepareLocalModel((pct) => setDownloadPct(pct));
      setOnDeviceStatus(next);
    } catch (err) {
      setRuns((prev) => ({
        ...prev,
        ON_DEVICE: {
          ...prev.ON_DEVICE,
          error:
            err instanceof Error
              ? err.message
              : "Failed to prepare local model.",
        },
      }));
    } finally {
      setDownloadPct(null);
    }
  };

  const runMode = async (mode: AIInferenceSource) => {
    if (!description.trim()) return;

    setRuns((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        loading: true,
        error: null,
      },
    }));

    const startedAt = performance.now();
    const reportInput = {
      title,
      description,
      location: locationAddress
        ? { lat: 0, lng: 0, address: locationAddress }
        : null,
    };

    try {
      const result =
        mode === "ON_DEVICE"
          ? await analyzeReportLocally(reportInput)
          : await analyzeReportWithCloud(reportInput);
      const durationMs = Math.round(performance.now() - startedAt);
      setRuns((prev) => ({
        ...prev,
        [mode]: {
          ...prev[mode],
          loading: false,
          durationMs,
          result,
          error: null,
        },
      }));
    } catch (err) {
      const durationMs = Math.round(performance.now() - startedAt);
      const message =
        err instanceof Error ? err.message : "Unknown error occurred.";
      setRuns((prev) => ({
        ...prev,
        [mode]: {
          ...prev[mode],
          loading: false,
          durationMs,
          result: null,
          error: message,
        },
      }));
    }
  };

  const runBoth = async () => {
    await Promise.all([runMode("ON_DEVICE"), runMode("IN_CLOUD")]);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight">
              <Sparkles className="h-7 w-7 text-accent" />
              Hybrid AI Verification
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Compare independent On-Device Local AI and Firebase Gemini Cloud
              AI side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={firebaseReady ? "default" : "destructive"}>
              Firebase: {firebaseReady ? "Configured" : "Missing Config"}
            </Badge>
            <Badge
              variant={
                onDeviceStatus === "available" ? "default" : "secondary"
              }
            >
              On-Device: {onDeviceStatus}
            </Badge>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Test Report Input</CardTitle>
            <CardDescription>
              Pick a sample issue report or enter custom text to compare both
              inference engines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SAMPLE_REPORTS.map((sample) => (
                <Button
                  key={sample.name}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTitle(sample.title);
                    setDescription(sample.description);
                    setLocationAddress(sample.location);
                  }}
                >
                  {sample.name}
                </Button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ai-test-title">Title</Label>
                <Input
                  id="ai-test-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ai-test-location">Location</Label>
                <Input
                  id="ai-test-location"
                  value={locationAddress}
                  onChange={(e) => setLocationAddress(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-test-desc">Description</Label>
              <Textarea
                id="ai-test-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="accent"
                onClick={runBoth}
                disabled={
                  runs.ON_DEVICE.loading ||
                  runs.IN_CLOUD.loading ||
                  !description.trim()
                }
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                Run Both Modes
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => runMode("ON_DEVICE")}
                disabled={runs.ON_DEVICE.loading || !description.trim()}
              >
                <Laptop className="mr-1.5 h-4 w-4" />
                Run Local Only
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => runMode("IN_CLOUD")}
                disabled={runs.IN_CLOUD.loading || !description.trim()}
              >
                <Cloud className="mr-1.5 h-4 w-4" />
                Run Cloud Only
              </Button>
              {(onDeviceStatus === "downloadable" ||
                onDeviceStatus === "downloading") && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handlePrepare}
                  disabled={downloadPct !== null}
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  {downloadPct !== null
                    ? `Downloading (${downloadPct}%)`
                    : "Prepare Local Model"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {([runs.ON_DEVICE, runs.IN_CLOUD] as TestRunState[]).map((run) => (
            <Card key={run.mode} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    {run.mode === "ON_DEVICE" ? (
                      <Laptop className="h-4 w-4 text-accent" />
                    ) : (
                      <Cloud className="h-4 w-4 text-accent" />
                    )}
                    {run.label}
                  </CardTitle>

                  <div className="flex items-center gap-2">
                    {run.durationMs !== null && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {run.durationMs} ms
                      </span>
                    )}
                    {run.result && (
                      <Badge
                        variant={
                          run.result.inferenceSource === "ON_DEVICE"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {run.result.inferenceSource}
                      </Badge>
                    )}
                  </div>
                </div>
                <CardDescription>
                  Engine:{" "}
                  <code>
                    {run.mode === "ON_DEVICE"
                      ? "localAI.ts (ONLY_ON_DEVICE)"
                      : "cloudAI.ts (gemini-3.5-flash-lite)"}
                  </code>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-4">
                {run.loading && (
                  <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-accent" />
                    Running {run.mode === "ON_DEVICE" ? "local" : "cloud"}{" "}
                    inference…
                  </div>
                )}

                {!run.loading && run.error && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Inference Error</AlertTitle>
                    <AlertDescription className="mt-1 break-words text-xs">
                      {run.error}
                    </AlertDescription>
                  </Alert>
                )}

                {!run.loading && run.result && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        Category: {run.result.analysis.category}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          SEVERITY_BADGE_CLASS[run.result.analysis.severity] ||
                          ""
                        }
                      >
                        Severity: {run.result.analysis.severity}
                      </Badge>
                      <Badge variant="outline">
                        Priority: {run.result.analysis.priority}
                      </Badge>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Summary
                      </p>
                      <p className="text-sm">{run.result.analysis.summary}</p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Recommended Action
                      </p>
                      <p className="text-sm">
                        {run.result.analysis.recommendedAction}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-status-resolved" />
                        Structured JSON Output
                      </p>
                      <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
                        {JSON.stringify(run.result, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {!run.loading && !run.result && !run.error && (
                  <p className="py-6 text-sm text-muted-foreground">
                    Click &ldquo;Run {run.mode === "ON_DEVICE" ? "Local Only" : "Cloud Only"}&rdquo; above to inspect the response.
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
};

export default AITestPage;
