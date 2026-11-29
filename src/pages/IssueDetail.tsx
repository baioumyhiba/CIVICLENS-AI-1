import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  Building,
  Mail,
  Image as ImageIcon,
  CheckCircle2,
  FileText,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { CategoryBadge } from "@/components/CategoryBadge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { MapPicker } from "@/components/MapPicker";
import { getIssueById } from "@/data/demoIssues";
import { getIssue } from "@/lib/issues";
import { auth } from "@/lib/firebase";
import type { Issue } from "@/types/issue";
import { HybridAnalysisPanel } from "@/components/ai/HybridAnalysisPanel";
import type { ReportAnalysisInput } from "@/types/ai";

const formatDisplayDate = (val: unknown) => {
  if (!val) return "Recent";
  const isTimestamp = (v: unknown): v is { toDate: () => Date } =>
    typeof v === "object" &&
    v !== null &&
    typeof (v as { toDate?: unknown }).toDate === "function";

  const date = isTimestamp(val)
    ? val.toDate()
    : new Date(val as string | number | Date);
  return Number.isNaN(date.getTime()) ? "Recent" : date.toLocaleString();
};

const IssueDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [issue, setIssue] = useState<Issue | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setIsAdmin(Boolean(currentUser));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!id) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const remote = await getIssue(id);
        if (!mounted) return;
        if (remote) {
          setIssue(remote);
        } else {
          const demo = getIssueById(id);
          setIssue(demo);
        }
      } catch (err) {
        console.error("Failed to load issue:", err);
        if (!mounted) return;
        const demo = getIssueById(id);
        setIssue(demo);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
            <p className="text-sm text-muted-foreground">Loading issue record...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4">
          <Card className="max-w-md border-border p-8 text-center shadow-sm">
            <h1 className="mb-2 font-display text-2xl font-bold text-foreground">
              Issue Not Found
            </h1>
            <p className="mb-6 text-sm text-muted-foreground">
              The civic report you're looking for doesn't exist or has been removed.
            </p>
            <Button variant="hero" onClick={() => navigate("/")}>
              Back to Monitoring Feed
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const issueDate = formatDisplayDate(issue.createdAt);
  const updatedDate = formatDisplayDate(issue.updatedAt);
  const mediaList = issue.media || [];
  const proofList = issue.resolutionProof || [];
  const historyList = issue.statusHistory || [];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8 lg:py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-5xl"
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mb-5 -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Monitoring Feed
          </Button>

          {/* Header Card */}
          <Card className="mb-8 border-border/90 shadow-sm">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={issue.status} />
                  <CategoryBadge category={issue.category} />
                </div>
                <span className="rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-xs font-semibold text-muted-foreground">
                  ID #{issue.id.slice(0, 8).toUpperCase()}
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                {issue.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-muted-foreground sm:text-sm">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-accent" />
                  Reported {issueDate}
                </span>
                {issue.location?.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-accent" />
                    {issue.location.address}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Content */}
            <div className="space-y-6 lg:col-span-2">
              {/* Description */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <FileText className="h-4 w-4 text-accent" />
                    Issue Description
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90 sm:text-base">
                    {issue.description}
                  </p>
                </CardContent>
              </Card>

              {/* Media */}
              {mediaList.length > 0 && (
                <Card className="border-border/90 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <ImageIcon className="h-4 w-4 text-accent" />
                      Submitted Evidence ({mediaList.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {mediaList.map((media, idx) => (
                        <div
                          key={media.id || media.url || idx}
                          className="overflow-hidden rounded-xl border border-border bg-muted/30"
                        >
                          {media.type === "image" ? (
                            <img
                              src={media.url}
                              alt={`Issue evidence ${idx + 1}`}
                              className="h-52 w-full object-cover"
                            />
                          ) : (
                            <video
                              src={media.url}
                              controls
                              className="h-52 w-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Location */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <MapPin className="h-4 w-4 text-accent" />
                    Pinned Location
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {issue.location?.address && (
                    <p className="mb-3 rounded-lg bg-muted/50 px-3 py-2 text-sm text-foreground">
                      {issue.location.address}
                    </p>
                  )}
                  <MapPicker
                    location={issue.location}
                    onLocationChange={() => {}}
                    readonly
                    className="h-[260px]"
                  />
                  {issue.location && (
                    <p className="mt-2.5 font-mono text-xs text-muted-foreground">
                      Coordinates: {issue.location.lat.toFixed(5)},{" "}
                      {issue.location.lng.toFixed(5)}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Resolution Proof */}
              {proofList.length > 0 && (
                <Card className="border-status-resolved/30 bg-status-resolved/5 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold text-status-resolved">
                      <CheckCircle2 className="h-4 w-4" />
                      Verified Resolution Proof ({proofList.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {proofList.map((media, idx) => (
                        <div
                          key={media.id || media.url || idx}
                          className="overflow-hidden rounded-xl border border-status-resolved/30 bg-card"
                        >
                          {media.type === "image" ? (
                            <img
                              src={media.url}
                              alt={`Resolution proof ${idx + 1}`}
                              className="h-52 w-full object-cover"
                            />
                          ) : (
                            <video
                              src={media.url}
                              controls
                              className="h-52 w-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Metadata Summary */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Clock className="h-4 w-4 text-accent" />
                    Report Telemetry
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <span className="text-muted-foreground">Current Status</span>
                    <StatusBadge status={issue.status} showIcon={false} />
                  </div>
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <span className="text-muted-foreground">Category</span>
                    <CategoryBadge category={issue.category} showIcon={false} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Last Updated</span>
                    <span className="font-medium text-foreground">
                      {updatedDate}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Hybrid AI Analysis Panel (Admin only) */}
              {isAdmin && (() => {
                const analysisInput: ReportAnalysisInput = {
                  id: issue.id,
                  title: issue.title,
                  description: issue.description,
                  category: issue.category,
                  status: issue.status,
                  location: issue.location ?? null,
                };
                return (
                  <HybridAnalysisPanel
                    report={analysisInput}
                    issueId={issue.id}
                    existingAnalysis={issue.aiAnalysis}
                  />
                );
              })()}

              {/* Status Timeline */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">
                    Resolution Audit Trail
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <StatusTimeline history={historyList} />
                </CardContent>
              </Card>

              {/* Resolver Info */}
              {issue.resolver && (
                <Card className="border-border/90 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <User className="h-4 w-4 text-accent" />
                      Assigned Response Team
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-sm">
                    <p className="font-semibold text-foreground">
                      {issue.resolver.name}
                    </p>
                    {issue.resolver.department && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Building className="h-4 w-4 text-accent" />
                        {issue.resolver.department}
                      </div>
                    )}
                    {issue.resolver.contact && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4 text-accent" />
                        {issue.resolver.contact}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default IssueDetailPage;
