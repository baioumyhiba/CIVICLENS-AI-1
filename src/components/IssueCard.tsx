import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MapPin,
  Calendar,
  ArrowUpRight,
  Image as ImageIcon,
  Paperclip,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { CategoryBadge } from "@/components/CategoryBadge";
import type { Issue } from "@/types/issue";

interface IssueCardProps {
  issue: Issue;
  index?: number;
}

export const IssueCard = ({ issue, index = 0 }: IssueCardProps) => {
  const issueDate = (() => {
    const created = issue.createdAt as unknown;
    const isTimestamp = (v: unknown): v is { toDate: () => Date } =>
      typeof v === "object" &&
      v !== null &&
      typeof (v as { toDate?: unknown }).toDate === "function";

    const date = isTimestamp(created)
      ? created.toDate()
      : new Date(created as string | number | Date | undefined);
    return Number.isNaN(date.getTime()) ? "Recent" : date.toLocaleDateString();
  })();

  const mediaList = issue.media || [];
  const thumbnailUrl = mediaList.find((m) => m?.type === "image")?.url;
  const isPrioritySafety =
    issue.category === "Safety" && issue.status !== "Resolved";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.3) }}
    >
      <Link to={`/issue/${issue.id}`} className="block">
        <Card className="group cursor-pointer overflow-hidden border-border/90 bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-md">
          <CardContent className="p-0">
            <div className="flex flex-col sm:flex-row">
              {/* Thumbnail */}
              <div className="relative h-44 w-full flex-shrink-0 overflow-hidden bg-muted sm:h-auto sm:w-52">
                {thumbnailUrl ? (
                  <img
                    src={thumbnailUrl}
                    alt={issue.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full min-h-[140px] flex-col items-center justify-center bg-muted/60 text-muted-foreground/60">
                    <ImageIcon className="h-9 w-9" />
                    <span className="mt-1.5 text-[11px] font-medium">
                      No photo attached
                    </span>
                  </div>
                )}
                <div className="absolute left-2.5 top-2.5">
                  <StatusBadge
                    status={issue.status}
                    className="bg-card/95 backdrop-blur-sm shadow-sm"
                  />
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CategoryBadge category={issue.category} />
                      {isPrioritySafety && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-destructive/25 bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                          <AlertCircle className="h-3 w-3" />
                          Safety Priority
                        </span>
                      )}
                    </div>
                    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                      #{issue.id.slice(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <h3 className="mb-1.5 font-display text-lg font-semibold text-foreground line-clamp-1 transition-colors group-hover:text-accent">
                    {issue.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground line-clamp-2">
                    {issue.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground/80" />
                      {issueDate}
                    </span>
                    {issue.location?.address && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-accent" />
                        <span className="line-clamp-1 max-w-[200px]">
                          {issue.location.address}
                        </span>
                      </span>
                    )}
                    {mediaList.length > 0 && (
                      <span className="flex items-center gap-1">
                        <Paperclip className="h-3.5 w-3.5" />
                        {mediaList.length} file{mediaList.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors group-hover:text-accent">
                    View Details
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
};
