import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "bg-muted text-muted-foreground",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/15 text-destructive",
  teal: "bg-success/15 text-success",
  "tier-pro": "bg-violet-500/15 text-violet-700",
  outline: "border border-border text-foreground",
};

export const Badge = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof variants }
>(({ className, variant = "default", ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
      variants[variant],
      className,
    )}
    {...props}
  />
));
Badge.displayName = "Badge";
