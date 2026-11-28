import { motion } from "framer-motion";
import { Clock, UserCheck, Loader2, CheckCircle2 } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import type { StatusHistoryEntry, IssueStatus } from "@/types/issue";

interface StatusTimelineProps {
  history: StatusHistoryEntry[];
}

const statusIcons: Record<IssueStatus, typeof Clock> = {
  Reported: Clock,
  Assigned: UserCheck,
  "In Progress": Loader2,
  Resolved: CheckCircle2,
};

const statusColors: Record<IssueStatus, string> = {
  Reported: "bg-status-reported",
  Assigned: "bg-status-assigned",
  "In Progress": "bg-status-in-progress",
  Resolved: "bg-status-resolved",
};

const formatTimestamp = (ts?: Timestamp | Date | string | number | null) => {
  if (!ts) return "Just now";
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString();
  }
  if (typeof (ts as { toDate?: () => Date })?.toDate === "function") {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  const d = new Date(ts as string | number | Date);
  return Number.isNaN(d.getTime()) ? "Just now" : d.toLocaleString();
};

export const StatusTimeline = ({ history }: StatusTimelineProps) => {
  const entries = history || [];

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-border" />

      <div className="space-y-5">
        {entries.map((entry, index) => {
          const Icon = statusIcons[entry.to] ?? Clock;
          const colorClass = statusColors[entry.to] ?? "bg-status-reported";
          const formattedDate = formatTimestamp(entry.changedAt);
          return (
            <motion.div
              key={`${entry.to}-${index}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08 }}
              className="relative pl-12"
            >
              {/* Icon */}
              <div
                className={`absolute left-1.5 top-1 z-10 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-card ${colorClass}`}
              >
                <Icon className="h-3.5 w-3.5 text-white" />
              </div>

              {/* Content */}
              <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {entry.to}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {formattedDate}
                  </span>
                </div>

                {entry.from && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Transitioned from{" "}
                    <span className="font-semibold text-foreground/80">
                      {entry.from}
                    </span>
                  </p>
                )}

                {entry.changedBy && (
                  <p className="mt-1.5 inline-block rounded-md bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground border border-border/70">
                    Updated by {entry.changedBy}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
