import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        // Status variants
        reported: "border-status-reported/25 bg-status-reported/10 text-status-reported",
        assigned: "border-status-assigned/25 bg-status-assigned/10 text-status-assigned",
        "in-progress": "border-status-in-progress/25 bg-status-in-progress/10 text-status-in-progress",
        resolved: "border-status-resolved/25 bg-status-resolved/10 text-status-resolved",
        // Category variants
        infrastructure: "border-category-infrastructure/20 bg-category-infrastructure/10 text-category-infrastructure",
        safety: "border-category-safety/20 bg-category-safety/10 text-category-safety",
        cleanliness: "border-category-cleanliness/20 bg-category-cleanliness/10 text-category-cleanliness",
        academics: "border-category-academics/20 bg-category-academics/10 text-category-academics",
        hostel: "border-category-hostel/20 bg-category-hostel/10 text-category-hostel",
        other: "border-category-other/20 bg-category-other/10 text-category-other",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
