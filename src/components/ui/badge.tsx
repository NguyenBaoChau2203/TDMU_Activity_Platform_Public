import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "coral" | "violet";
};

const variants = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-surface-container text-primary-strong",
  outline: "border border-border bg-surface-white text-on-surface-variant",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  coral: "bg-coral-surface text-coral",
  violet: "bg-violet-surface text-violet",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
