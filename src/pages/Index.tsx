import { useState, useMemo, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Plus,
  AlertTriangle,
  Eye,
  CheckCircle2,
  Clock,
  Activity,
  MapPin,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Layers,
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { BrandLogo } from "@/components/BrandLogo";
import { IssueCard } from "@/components/IssueCard";
import { FilterBar } from "@/components/FilterBar";
import { IssueMapOverview } from "@/components/IssueMapOverview";
import { listenToIssues } from "@/lib/issues";
import type { Issue, IssueStatus, IssueCategory } from "@/types/issue";

const ALL_CATEGORIES: IssueCategory[] = [
  "Infrastructure",
  "Safety",
  "Cleanliness",
  "Academics",
  "Hostel",
  "Other",
];

const CATEGORY_CHART_COLORS: Record<IssueCategory, string> = {
  Infrastructure: "#2563EB",
  Safety: "#DC2626",
  Cleanliness: "#0D9488",
  Academics: "#0284C7",
  Hostel: "#D97706",
  Other: "#64748B",
};

const Index = () => {
  const [statusFilter, setStatusFilter] = useState<IssueStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | "all">(
    "all"
  );
  const [sortOrder, setSortOrder] = useState<"latest" | "oldest">("latest");
  const [searchQuery, setSearchQuery] = useState("");

  const [issues, setIssues] = useState<Issue[]>([]);
  const issuesRef = useRef<HTMLDivElement | null>(null);

  // Listen to issues (Firestore or demo fallback)
  useEffect(() => {
    const unsub = listenToIssues((items) => setIssues(items));
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const filteredIssues = useMemo(() => {
    let list = [...issues];

    if (statusFilter !== "all") {
      list = list.filter((i) => i.status === statusFilter);
    }
    if (categoryFilter !== "all") {
      list = list.filter((i) => i.category === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.location?.address || "").toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q)
      );
    }

    const toMillis = (val: unknown) => {
      if (!val) return 0;
      const v = val as { toDate?: () => Date };
      if (v && typeof v.toDate === "function") return v.toDate().getTime();
      const n = Date.parse(String(val));
      return Number.isNaN(n) ? 0 : n;
    };

    list.sort((a, b) => {
      const dateA = toMillis(a.createdAt as unknown);
      const dateB = toMillis(b.createdAt as unknown);
      return sortOrder === "latest" ? dateB - dateA : dateA - dateB;
    });

    return list;
  }, [issues, statusFilter, categoryFilter, sortOrder, searchQuery]);

  const stats = useMemo(() => {
    const total = issues.length;
    const reported = issues.filter((i) => i.status === "Reported").length;
    const inProgress = issues.filter(
      (i) => i.status === "In Progress" || i.status === "Assigned"
    ).length;
    const resolved = issues.filter((i) => i.status === "Resolved").length;
    const safetyOpen = issues.filter(
      (i) => i.category === "Safety" && i.status !== "Resolved"
    ).length;
    const resolutionRate =
      total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      total,
      reported,
      inProgress,
      resolved,
      safetyOpen,
      resolutionRate,
    };
  }, [issues]);

  const categoryDistribution = useMemo(() => {
    return ALL_CATEGORIES.map((category) => ({
      category,
      shortName: category.slice(0, 6),
      count: issues.filter((i) => i.category === category).length,
      color: CATEGORY_CHART_COLORS[category],
    }));
  }, [issues]);

  const clearFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setSearchQuery("");
  };

  const quickStatuses: (IssueStatus | "all")[] = [
    "all",
    "Reported",
    "Assigned",
    "In Progress",
    "Resolved",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      {/* Hero Banner */}
      <section className="relative overflow-hidden gradient-hero pb-20 pt-14 lg:pb-24 lg:pt-20">
        <div className="civic-grid-pattern absolute inset-0 opacity-70" />

        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-teal-200 uppercase">
                <ShieldCheck className="h-4 w-4 text-teal-300" />
                CIVICLENS AI • Civic Issue Monitoring Platform
              </div>

              <h1 className="mb-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                See the issue. Understand the impact.{" "}
                <span className="text-teal-300">Improve your city.</span>
              </h1>

              <p className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Report public infrastructure, safety, and civic maintenance
                issues anonymously. Monitor real-time resolution progress with
                geolocated evidence and verifiable accountability.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <Link to="/report">
                  <Button variant="hero" size="lg" className="gap-2 font-semibold">
                    <Plus className="h-4 w-4" />
                    Report an Issue
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  onClick={() =>
                    issuesRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  <Eye className="h-4 w-4" />
                  Browse Public Feed
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Overlapping KPI Telemetry Cards */}
      <section className="container relative z-10 mx-auto -mt-10 px-4">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
          {[
            {
              label: "Total Reports",
              value: stats.total,
              sub: `${stats.safetyOpen} open safety alert${stats.safetyOpen === 1 ? "" : "s"}`,
              icon: Layers,
              iconBg: "bg-primary/10 text-primary",
            },
            {
              label: "Awaiting Triage",
              value: stats.reported,
              sub: "Newly reported items",
              icon: Clock,
              iconBg: "bg-status-reported/15 text-status-reported",
            },
            {
              label: "Active Response",
              value: stats.inProgress,
              sub: "Assigned or in progress",
              icon: Activity,
              iconBg: "bg-status-in-progress/15 text-status-in-progress",
            },
            {
              label: "Resolved Issues",
              value: stats.resolved,
              sub: `${stats.resolutionRate}% resolution rate`,
              icon: CheckCircle2,
              iconBg: "bg-status-resolved/15 text-status-resolved",
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <Card className="border-border/90 bg-card shadow-md">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {stat.label}
                        </p>
                        <p className="mt-1.5 font-display text-3xl font-bold text-foreground">
                          {stat.value}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {stat.sub}
                        </p>
                      </div>
                      <div
                        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Civic Monitoring Insights: Map + Category Breakdown */}
      <section className="container mx-auto px-4 pt-10">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Map Visualization */}
          <Card className="border-border/90 shadow-sm lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <MapPin className="h-4 w-4 text-accent" />
                  Live Issue Location Map
                  <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Morocco
                  </span>
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Click any marker to inspect status and location evidence
                </p>
              </div>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                {
                  filteredIssues.filter(
                    (i) =>
                      typeof i.location?.lat === "number" &&
                      typeof i.location?.lng === "number"
                  ).length
                }{" "}
                pinned
              </span>
            </CardHeader>
            <CardContent>
              <IssueMapOverview issues={filteredIssues} heightClass="h-[320px]" />
            </CardContent>
          </Card>

          {/* Category Distribution */}
          <Card className="border-border/90 shadow-sm lg:col-span-5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <BarChart3 className="h-4 w-4 text-accent" />
                Reports by Category
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Live breakdown across civic categories — click a chip to filter
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-[195px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryDistribution}
                    margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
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
                      formatter={(value: number) => [value, "Reports"]}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.category || ""
                      }
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {categoryDistribution.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                {categoryDistribution.map((item) => {
                  const active = categoryFilter === item.category;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() =>
                        setCategoryFilter(active ? "all" : item.category)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: active ? "#FFFFFF" : item.color,
                        }}
                      />
                      {item.category}
                      <span className="opacity-75">({item.count})</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Public Issue Feed */}
      <section ref={issuesRef} className="container mx-auto flex-1 px-4 py-10 lg:py-14">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              Public Issue Feed
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Showing {filteredIssues.length} of {issues.length} reported civic
              issue{issues.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {quickStatuses.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-card text-muted-foreground border border-border hover:text-foreground"
                }`}
              >
                {status === "all" ? "All" : status}
              </button>
            ))}
          </div>
        </div>

        <FilterBar
          statusFilter={statusFilter}
          categoryFilter={categoryFilter}
          sortOrder={sortOrder}
          searchQuery={searchQuery}
          onStatusChange={setStatusFilter}
          onCategoryChange={setCategoryFilter}
          onSortChange={setSortOrder}
          onSearchChange={setSearchQuery}
          onClearFilters={clearFilters}
        />

        <div className="mt-6 space-y-4">
          {filteredIssues.length > 0 ? (
            filteredIssues.map((issue, index) => (
              <IssueCard key={issue.id} issue={issue} index={index} />
            ))
          ) : (
            <Card className="border-border bg-card p-12 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <AlertTriangle className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                No matching issues found
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Try clearing your filters or submit a new civic issue report.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
                <Link to="/report">
                  <Button variant="hero" className="gap-1.5">
                    Report an Issue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-primary text-primary-foreground">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <BrandLogo theme="dark" size="sm" showTagline />
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
            <Link to="/" className="hover:text-white transition-colors">
              Monitoring Feed
            </Link>
            <Link to="/report" className="hover:text-white transition-colors">
              Report Issue
            </Link>
            <Link
              to="/admin/login"
              className="hover:text-white transition-colors"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
