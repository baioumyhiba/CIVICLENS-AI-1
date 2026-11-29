import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import {
  LogOut,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
  Filter,
  Eye,
  LayoutDashboard,
  Map as MapIcon,
  ExternalLink,
  Layers,
  Menu,
  X,
  BarChart3,
  UserCheck,
  Brain,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import { HybridAnalysisPanel } from "@/components/ai/HybridAnalysisPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { CategoryBadge } from "@/components/CategoryBadge";
import { BrandLogo } from "@/components/BrandLogo";
import { IssueMapOverview } from "@/components/IssueMapOverview";
import { MediaUploader } from "@/components/MediaUploader";
import { auth } from "@/lib/firebase";
import {
  listenToIssues,
  updateIssueStatus,
  assignResolver,
  addResolutionProof,
} from "@/lib/issues";
import type { Issue, IssueStatus, IssueCategory } from "@/types/issue";
import { useToast } from "@/hooks/use-toast";

const ALL_CATEGORIES: IssueCategory[] = [
  "Infrastructure",
  "Safety",
  "Cleanliness",
  "Academics",
  "Hostel",
  "Other",
];

const CATEGORY_COLORS: Record<IssueCategory, string> = {
  Infrastructure: "#2563EB",
  Safety: "#DC2626",
  Cleanliness: "#0D9488",
  Academics: "#0284C7",
  Hostel: "#D97706",
  Other: "#64748B",
};

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "map" | "analysis">("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<IssueStatus | "all">("all");
  const [analysisFilter, setAnalysisFilter] = useState<
    "all" | "pending" | "analyzed" | "high" | "critical"
  >("all");
  const [selectedAnalysisIssueId, setSelectedAnalysisIssueId] = useState<
    string | null
  >(null);
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | "all">(
    "all"
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<IssueStatus | "">("");
  const [resolverName, setResolverName] = useState("");
  const [resolverDept, setResolverDept] = useState("");
  const [resolverContact, setResolverContact] = useState("");
  const [adminImages, setAdminImages] = useState<File[]>([]);
  const [adminVideo, setAdminVideo] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (!currentUser) {
        navigate("/admin/login");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const unsub = listenToIssues((items) => setIssues(items));
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: "Logged out",
        description: "You've been logged out successfully.",
      });
      navigate("/admin/login");
    } catch {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        (issue.location?.address || "").toLowerCase().includes(q) ||
        (issue.id || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || issue.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" || issue.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [issues, searchQuery, statusFilter, categoryFilter]);

  const analysisIssues = useMemo(() => {
    return issues.filter((issue) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        (issue.location?.address || "").toLowerCase().includes(q) ||
        (issue.id || "").toLowerCase().includes(q);
      const matchesAnalysis =
        analysisFilter === "all" ||
        (analysisFilter === "pending" && !issue.aiAnalysis) ||
        (analysisFilter === "analyzed" && Boolean(issue.aiAnalysis)) ||
        (analysisFilter === "high" &&
          issue.aiAnalysis?.severity === "High") ||
        (analysisFilter === "critical" &&
          (issue.aiAnalysis?.severity === "Critical" ||
            issue.aiAnalysis?.priority === "Urgent"));
      return matchesSearch && matchesAnalysis;
    });
  }, [issues, searchQuery, analysisFilter]);

  const selectedAnalysisIssue = useMemo(() => {
    if (!selectedAnalysisIssueId) return null;
    return issues.find((i) => i.id === selectedAnalysisIssueId) ?? null;
  }, [issues, selectedAnalysisIssueId]);


  const stats = useMemo(() => {
    const total = issues.length;
    const reported = issues.filter((i) => i.status === "Reported").length;
    const inProgress = issues.filter(
      (i) => i.status === "In Progress" || i.status === "Assigned"
    ).length;
    const resolved = issues.filter((i) => i.status === "Resolved").length;
    const resolutionRate =
      total > 0 ? Math.round((resolved / total) * 100) : 0;

    return { total, reported, inProgress, resolved, resolutionRate };
  }, [issues]);

  const categoryData = useMemo(() => {
    return ALL_CATEGORIES.map((category) => ({
      category,
      shortName: category.slice(0, 6),
      count: issues.filter((i) => i.category === category).length,
      color: CATEGORY_COLORS[category],
    }));
  }, [issues]);

  const formatDate = (value: unknown) => {
    if (!value) return "—";
    if (typeof (value as { toDate?: () => Date })?.toDate === "function") {
      value = (value as { toDate: () => Date }).toDate();
    }
    let date: Date | null = null;
    if (typeof value === "number" || typeof value === "string") {
      date = new Date(value);
    } else if (value instanceof Date) {
      date = value;
    }
    if (!date || isNaN(date.getTime())) return "—";
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-primary p-5 text-primary-foreground">
      <div>
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo theme="dark" size="sm" />
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Operations
        </p>

        <nav className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab("dashboard");
              setMobileSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "dashboard"
                ? "bg-accent text-white shadow-sm"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard & Triage
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("map");
              setMobileSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "map"
                ? "bg-accent text-white shadow-sm"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            Spatial Issue Map
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("analysis");
              setMobileSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "analysis"
                ? "bg-accent text-white shadow-sm"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Brain className="h-4 w-4" />
            AI Report Analysis
          </button>

          <Link
            to="/"
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="h-4 w-4" />
              Public Portal
            </span>
          </Link>
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Signed In Admin
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-200">{user.email}</p>
        </div>

        <Button
          variant="ghost"
          onClick={handleLogout}
          className="w-full justify-start text-slate-200 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-shrink-0 border-r border-border lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full w-64">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="font-display text-lg font-bold text-foreground">
                  CIVICLENS AI Operations Console
                </h1>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  See the issue. Understand the impact. Improve your city.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground sm:inline-flex">
                {stats.resolutionRate}% Resolved
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-6xl space-y-6"
          >
            {/* KPI Stats Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Total Issues",
                  value: stats.total,
                  icon: Layers,
                  iconClass: "bg-primary/10 text-primary",
                },
                {
                  label: "Reported",
                  value: stats.reported,
                  icon: Clock,
                  iconClass: "bg-status-reported/15 text-status-reported",
                },
                {
                  label: "In Progress",
                  value: stats.inProgress,
                  icon: Activity,
                  iconClass: "bg-status-in-progress/15 text-status-in-progress",
                },
                {
                  label: "Resolved",
                  value: stats.resolved,
                  icon: CheckCircle2,
                  iconClass: "bg-status-resolved/15 text-status-resolved",
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <Card key={stat.label} className="border-border/90 shadow-sm">
                    <CardContent className="flex items-center justify-between p-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {stat.label}
                        </p>
                        <p className="mt-1 font-display text-2xl font-bold text-foreground">
                          {stat.value}
                        </p>
                      </div>
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {activeTab === "map" ? (
              <Card className="border-border/90 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <MapIcon className="h-4 w-4 text-accent" />
                    City-Wide Issue Spatial View
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <IssueMapOverview
                    issues={filteredIssues}
                    heightClass="h-[520px]"
                  />
                </CardContent>
              </Card>
            ) : activeTab === "analysis" ? (
              <div className="space-y-6">
                <Card className="border-border/90 shadow-sm">
                  <CardHeader className="border-b border-border/60 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Brain className="h-4 w-4 text-accent" />
                        AI Report Analysis ({analysisIssues.length})
                      </CardTitle>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative min-w-[220px] flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Search by tracking ID, title, or location..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10"
                        />
                      </div>

                      <Select
                        value={analysisFilter}
                        onValueChange={(v) =>
                          setAnalysisFilter(
                            v as "all" | "pending" | "analyzed" | "high" | "critical"
                          )
                        }
                      >
                        <SelectTrigger className="w-[185px]">
                          <SelectValue placeholder="Filter reports" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All reports</SelectItem>
                          <SelectItem value="pending">Pending analysis</SelectItem>
                          <SelectItem value="analyzed">Analyzed</SelectItem>
                          <SelectItem value="high">High severity</SelectItem>
                          <SelectItem value="critical">Critical priority</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-border">
                      <Table>
                        <TableHeader className="bg-muted/40">
                          <TableRow>
                            <TableHead className="min-w-[100px]">Tracking ID</TableHead>
                            <TableHead className="min-w-[220px]">Report</TableHead>
                            <TableHead className="min-w-[120px]">Category</TableHead>
                            <TableHead className="min-w-[105px]">Date</TableHead>
                            <TableHead className="min-w-[120px]">Status</TableHead>
                            <TableHead className="min-w-[120px]">AI Status</TableHead>
                            <TableHead className="min-w-[130px]">Severity / Priority</TableHead>
                            <TableHead className="min-w-[110px] text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {analysisIssues.map((issue) => {
                            const isSelected = selectedAnalysisIssueId === issue.id;
                            const hasAI = Boolean(issue.aiAnalysis);
                            return (
                              <TableRow
                                key={issue.id}
                                className={
                                  isSelected
                                    ? "bg-accent/5 hover:bg-accent/10"
                                    : "hover:bg-muted/30"
                                }
                              >
                                <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                                  #{issue.id.slice(0, 8).toUpperCase()}
                                </TableCell>
                                <TableCell>
                                  <p className="font-medium text-foreground line-clamp-1">
                                    {issue.title}
                                  </p>
                                  {issue.location?.address && (
                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                      {issue.location.address}
                                    </p>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <CategoryBadge
                                    category={issue.category}
                                    showIcon={false}
                                  />
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {formatDate(issue.createdAt)}
                                </TableCell>
                                <TableCell>
                                  <StatusBadge
                                    status={issue.status}
                                    showIcon={false}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className={
                                      hasAI
                                        ? "border-status-resolved/40 bg-status-resolved/10 text-status-resolved"
                                        : "border-border bg-muted text-muted-foreground"
                                    }
                                  >
                                    {hasAI ? "Analyzed" : "Pending"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {issue.aiAnalysis ? (
                                    <span className="font-medium text-foreground">
                                      {issue.aiAnalysis.severity} / {issue.aiAnalysis.priority}
                                    </span>
                                  ) : (
                                    "—"
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant={isSelected ? "secondary" : "outline"}
                                    size="sm"
                                    onClick={() => setSelectedAnalysisIssueId(issue.id)}
                                  >
                                    <Brain className="mr-1.5 h-3.5 w-3.5" />
                                    {isSelected ? "Selected" : "Analyze"}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    {analysisIssues.length === 0 && (
                      <div className="py-10 text-center">
                        <AlertTriangle className="mx-auto h-9 w-9 text-muted-foreground/50" />
                        <p className="mt-2.5 text-sm text-muted-foreground">
                          No reports match your current AI analysis filters.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {selectedAnalysisIssue ? (
                  <div className="grid gap-6 lg:grid-cols-12">
                    <Card className="border-border/90 shadow-sm lg:col-span-5">
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                            #{selectedAnalysisIssue.id.slice(0, 8).toUpperCase()}
                          </span>
                          <StatusBadge status={selectedAnalysisIssue.status} showIcon={false} />
                        </div>
                        <CardTitle className="pt-2 text-base font-semibold">
                          {selectedAnalysisIssue.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <CategoryBadge category={selectedAnalysisIssue.category} showIcon={false} />
                          <span className="text-xs text-muted-foreground">
                            Submitted {formatDate(selectedAnalysisIssue.createdAt)}
                          </span>
                        </div>
                        {selectedAnalysisIssue.location?.address && (
                          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-foreground">
                            {selectedAnalysisIssue.location.address}
                          </p>
                        )}
                        <div>
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Description
                          </p>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                            {selectedAnalysisIssue.description}
                          </p>
                        </div>
                        <div className="pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/issue/${selectedAnalysisIssue.id}`)}
                          >
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Open Full Report
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="lg:col-span-7">
                      <HybridAnalysisPanel
                        key={selectedAnalysisIssue.id}
                        report={{
                          id: selectedAnalysisIssue.id,
                          title: selectedAnalysisIssue.title,
                          description: selectedAnalysisIssue.description,
                          category: selectedAnalysisIssue.category,
                          status: selectedAnalysisIssue.status,
                          location: selectedAnalysisIssue.location ?? null,
                        }}
                        issueId={selectedAnalysisIssue.id}
                        existingAnalysis={selectedAnalysisIssue.aiAnalysis}
                      />
                    </div>
                  </div>
                ) : (
                  <Card className="border-dashed border-border/90 shadow-none">
                    <CardContent className="py-10 text-center">
                      <Brain className="mx-auto h-9 w-9 text-accent/60" />
                      <p className="mt-2.5 text-sm font-medium text-foreground">
                        Select a report to analyze
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Choose any submitted report from the table above to run Local AI (Gemini Nano) or Cloud AI (Gemini) analysis and save results to Firestore.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <>
                {/* Analytics Row */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <Card className="border-border/90 shadow-sm lg:col-span-7">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <BarChart3 className="h-4 w-4 text-accent" />
                        Volume by Category
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={categoryData}
                            margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                          >
                            <XAxis
                              dataKey="shortName"
                              tick={{ fontSize: 11, fill: "#64748B" }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              cursor={{ fill: "rgba(15, 23, 42, 0.04)" }}
                              contentStyle={{
                                borderRadius: "10px",
                                border: "1px solid #E2E8F0",
                                fontSize: "12px",
                              }}
                              formatter={(value: number) => [value, "Issues"]}
                              labelFormatter={(_, payload) =>
                                payload?.[0]?.payload?.category || ""
                              }
                            />
                            <Bar
                              dataKey="count"
                              radius={[6, 6, 0, 0]}
                              maxBarSize={36}
                            >
                              {categoryData.map((entry) => (
                                <Cell key={entry.category} fill={entry.color} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-border/90 shadow-sm lg:col-span-5">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <MapIcon className="h-4 w-4 text-accent" />
                        Live Issue Map Preview
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <IssueMapOverview
                        issues={filteredIssues}
                        heightClass="h-[200px]"
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* Issues Table */}
                <Card className="border-border/90 shadow-sm">
                  <CardHeader className="border-b border-border/60 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Filter className="h-4 w-4 text-accent" />
                        Manage Issues ({filteredIssues.length})
                      </CardTitle>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-5">
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative min-w-[220px] flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Search by title, location, or ID..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <Select
                        value={statusFilter}
                        onValueChange={(v) =>
                          setStatusFilter(v as IssueStatus | "all")
                        }
                      >
                        <SelectTrigger className="w-[155px]">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="Reported">Reported</SelectItem>
                          <SelectItem value="Assigned">Assigned</SelectItem>
                          <SelectItem value="In Progress">
                            In Progress
                          </SelectItem>
                          <SelectItem value="Resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={categoryFilter}
                        onValueChange={(v) =>
                          setCategoryFilter(v as IssueCategory | "all")
                        }
                      >
                        <SelectTrigger className="w-[165px]">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {ALL_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <Table>
                        <TableHeader className="bg-muted/40">
                          <TableRow>
                            <TableHead className="min-w-[95px]">ID</TableHead>
                            <TableHead className="min-w-[240px]">Issue</TableHead>
                            <TableHead className="min-w-[125px]">
                              Category
                            </TableHead>
                            <TableHead className="min-w-[125px]">
                              Status
                            </TableHead>
                            <TableHead className="min-w-[150px]">
                              Resolver
                            </TableHead>
                            <TableHead className="min-w-[105px]">Date</TableHead>
                            <TableHead className="min-w-[130px] text-right">
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredIssues.map((issue) => (
                            <React.Fragment key={issue.id}>
                              <TableRow className="hover:bg-muted/30">
                                <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                                  #{issue.id.slice(0, 8).toUpperCase()}
                                </TableCell>
                                <TableCell>
                                  <p className="font-medium text-foreground line-clamp-1">
                                    {issue.title}
                                  </p>
                                  {issue.location?.address && (
                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                      {issue.location.address}
                                    </p>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <CategoryBadge
                                    category={issue.category}
                                    showIcon={false}
                                  />
                                </TableCell>
                                <TableCell>
                                  <StatusBadge
                                    status={issue.status}
                                    showIcon={false}
                                  />
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {issue.resolver?.name ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                                      <UserCheck className="h-3.5 w-3.5 text-accent" />
                                      {issue.resolver.name}
                                    </span>
                                  ) : (
                                    "Unassigned"
                                  )}
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {formatDate(issue.createdAt)}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        navigate(`/issue/${issue.id}`)
                                      }
                                      title="View details"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant={
                                        editingId === issue.id
                                          ? "secondary"
                                          : "outline"
                                      }
                                      size="sm"
                                      onClick={() => {
                                        if (editingId === issue.id) {
                                          setEditingId(null);
                                        } else {
                                          setEditingId(issue.id);
                                          setEditStatus(issue.status);
                                          setResolverName(
                                            issue.resolver?.name ?? ""
                                          );
                                          setResolverDept(
                                            issue.resolver?.department ?? ""
                                          );
                                          setResolverContact(
                                            issue.resolver?.contact ?? ""
                                          );
                                        }
                                      }}
                                    >
                                      Manage
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>

                              {editingId === issue.id && (
                                <TableRow className="bg-muted/20">
                                  <TableCell colSpan={7}>
                                    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
                                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                        <Select
                                          value={editStatus}
                                          onValueChange={(v) =>
                                            setEditStatus(v as IssueStatus)
                                          }
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Status" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="Assigned">
                                              Assigned
                                            </SelectItem>
                                            <SelectItem value="In Progress">
                                              In Progress
                                            </SelectItem>
                                            <SelectItem value="Resolved">
                                              Resolved
                                            </SelectItem>
                                          </SelectContent>
                                        </Select>

                                        <Input
                                          placeholder="Resolver / Team name"
                                          value={resolverName}
                                          onChange={(e) =>
                                            setResolverName(e.target.value)
                                          }
                                        />
                                        <Input
                                          placeholder="Department"
                                          value={resolverDept}
                                          onChange={(e) =>
                                            setResolverDept(e.target.value)
                                          }
                                        />
                                        <Input
                                          placeholder="Contact email / phone"
                                          value={resolverContact}
                                          onChange={(e) =>
                                            setResolverContact(e.target.value)
                                          }
                                        />
                                      </div>

                                      {editStatus === "Resolved" && (
                                        <div>
                                          <p className="mb-2 text-xs font-semibold text-foreground">
                                            Upload resolution photos / video
                                            (required)
                                          </p>
                                          <MediaUploader
                                            images={adminImages}
                                            video={adminVideo}
                                            onImagesChange={setAdminImages}
                                            onVideoChange={setAdminVideo}
                                            maxImages={5}
                                          />
                                        </div>
                                      )}

                                      <div className="flex items-center gap-2">
                                        <Button
                                          variant="hero"
                                          disabled={isSaving}
                                          onClick={async () => {
                                            try {
                                              if (
                                                editStatus === "Resolved" &&
                                                adminImages.length === 0 &&
                                                !adminVideo
                                              ) {
                                                toast({
                                                  title: "Missing media",
                                                  description:
                                                    "You must upload a photo or video when marking as Resolved.",
                                                  variant: "destructive",
                                                });
                                                return;
                                              }

                                              setIsSaving(true);

                                              if (editStatus) {
                                                await updateIssueStatus(
                                                  issue.id,
                                                  editStatus,
                                                  user.email ?? undefined
                                                );
                                              }

                                              if (
                                                resolverName ||
                                                resolverDept ||
                                                resolverContact
                                              ) {
                                                await assignResolver(issue.id, {
                                                  name: resolverName,
                                                  department: resolverDept,
                                                  contact: resolverContact,
                                                });
                                              }

                                              if (editStatus === "Resolved") {
                                                await addResolutionProof(
                                                  issue.id,
                                                  adminImages,
                                                  adminVideo
                                                );
                                              }

                                              toast({
                                                title: "Saved",
                                                description: "Issue updated.",
                                              });
                                              setEditingId(null);
                                              setAdminImages([]);
                                              setAdminVideo(null);
                                            } catch (err) {
                                              console.error(err);
                                              toast({
                                                title: "Error",
                                                description:
                                                  "Failed to update issue.",
                                                variant: "destructive",
                                              });
                                            } finally {
                                              setIsSaving(false);
                                            }
                                          }}
                                        >
                                          {isSaving ? "Saving..." : "Save Changes"}
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          onClick={() => setEditingId(null)}
                                        >
                                          Cancel
                                        </Button>
                                      </div>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </React.Fragment>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {filteredIssues.length === 0 && (
                      <div className="py-12 text-center">
                        <AlertTriangle className="mx-auto h-10 w-10 text-muted-foreground/50" />
                        <p className="mt-3 text-sm text-muted-foreground">
                          No issues found matching your filters.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
