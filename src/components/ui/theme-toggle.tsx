"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      aria-pressed={isDark}
      id="theme-toggle"
      onClick={toggleTheme}
      title={isDark ? "Giao diện sáng" : "Giao diện tối"}
      type="button"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
        "text-on-surface-variant hover:text-primary hover:bg-surface-container-low/60",
        "cursor-pointer",
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
    </button>
  );
}
