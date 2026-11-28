import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { IssueStatus, IssueCategory } from "@/types/issue";
import { Filter, SortAsc, SortDesc, X, Search } from "lucide-react";

interface FilterBarProps {
  statusFilter: IssueStatus | "all";
  categoryFilter: IssueCategory | "all";
  sortOrder: "latest" | "oldest";
  searchQuery?: string;
  onStatusChange: (status: IssueStatus | "all") => void;
  onCategoryChange: (category: IssueCategory | "all") => void;
  onSortChange: (sort: "latest" | "oldest") => void;
  onSearchChange?: (query: string) => void;
  onClearFilters: () => void;
}

const statuses: (IssueStatus | "all")[] = [
  "all",
  "Reported",
  "Assigned",
  "In Progress",
  "Resolved",
];
const categories: (IssueCategory | "all")[] = [
  "all",
  "Infrastructure",
  "Safety",
  "Cleanliness",
  "Academics",
  "Hostel",
  "Other",
];

export const FilterBar = ({
  statusFilter,
  categoryFilter,
  sortOrder,
  searchQuery = "",
  onStatusChange,
  onCategoryChange,
  onSortChange,
  onSearchChange,
  onClearFilters,
}: FilterBarProps) => {
  const hasFilters =
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-sm lg:flex-row lg:items-center">
      {onSearchChange && (
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, description, location, or ID..."
            className="h-9 bg-background pl-9 text-sm"
          />
        </div>
      )}

      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar whitespace-nowrap">
        <div className="hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:flex flex-shrink-0">
          <Filter className="h-3.5 w-3.5" />
          Filter
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) => onStatusChange(v as IssueStatus | "all")}
        >
          <SelectTrigger className="h-9 w-[145px] flex-shrink-0 bg-background text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status === "all" ? "All Statuses" : status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={categoryFilter}
          onValueChange={(v) => onCategoryChange(v as IssueCategory | "all")}
        >
          <SelectTrigger className="h-9 w-[155px] flex-shrink-0 bg-background text-sm">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category === "all" ? "All Categories" : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant={sortOrder === "latest" ? "secondary" : "outline"}
          size="sm"
          onClick={() =>
            onSortChange(sortOrder === "latest" ? "oldest" : "latest")
          }
          className="h-9 gap-1.5 flex-shrink-0"
        >
          {sortOrder === "latest" ? (
            <>
              <SortDesc className="h-4 w-4" />
              Latest
            </>
          ) : (
            <>
              <SortAsc className="h-4 w-4" />
              Oldest
            </>
          )}
        </Button>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-9 gap-1 text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <X className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};
