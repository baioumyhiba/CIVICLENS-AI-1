import { cn } from "@/lib/utils";

interface BrandLogoProps {
  theme?: "light" | "dark";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const BrandLogo = ({
  theme = "light",
  showTagline = false,
  size = "md",
  className,
}: BrandLogoProps) => {
  const isDark = theme === "dark";

  const iconSizes = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const titleSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-xl",
  };

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex flex-shrink-0 items-center justify-center rounded-xl shadow-sm ring-1",
          isDark
            ? "bg-white/10 ring-white/15"
            : "bg-primary ring-primary/10",
          iconSizes[size]
        )}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <circle
            cx="18"
            cy="16.5"
            r="9.5"
            stroke="#14B8A6"
            strokeWidth="2.4"
          />
          <circle
            cx="18"
            cy="16.5"
            r="4.5"
            fill="#14B8A6"
            fillOpacity="0.22"
            stroke="#2DD4BF"
            strokeWidth="1.8"
          />
          <circle cx="18" cy="16.5" r="1.8" fill="#FFFFFF" />
          <path d="M18 26L14.2 30.2H21.8L18 26Z" fill="#14B8A6" />
        </svg>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "font-display font-extrabold tracking-tight",
              titleSizes[size],
              isDark ? "text-white" : "text-foreground"
            )}
          >
            CIVICLENS
          </span>
          <span
            className={cn(
              "rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
              isDark
                ? "bg-teal-400/20 text-teal-300 ring-1 ring-teal-400/30"
                : "bg-accent/15 text-accent ring-1 ring-accent/25"
            )}
          >
            AI
          </span>
        </div>
        {showTagline && (
          <p
            className={cn(
              "truncate text-[11px] font-medium",
              isDark ? "text-slate-300" : "text-muted-foreground"
            )}
          >
            See the issue. Understand the impact. Improve your city.
          </p>
        )}
      </div>
    </div>
  );
};
