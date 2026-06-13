import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md";
};

const variants = {
  primary:
    "bg-primary text-white! shadow-[0_1px_2px_rgba(0,85,165,0.25)] hover:bg-primary-container active:bg-primary-container [&_*]:text-white!",
  secondary:
    "bg-surface-container text-primary-strong hover:bg-surface-container-high active:bg-surface-container-highest",
  outline:
    "border border-border bg-card text-foreground shadow-[0_1px_2px_rgba(0,85,165,0.05)] hover:border-primary/40 hover:bg-surface-container-low hover:text-primary active:bg-surface-container",
  ghost: "text-muted-foreground hover:bg-surface-container-low hover:text-primary active:bg-surface-container",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
};

export function Button({
  asChild = false,
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55",
        "[&_svg]:shrink-0 [&_svg]:text-current",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
