"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type InfiniteSliderProps = {
  children: React.ReactNode;
  gap?: number;
  speed?: number;
  speedOnHover?: number;
  direction?: "horizontal" | "vertical";
  reverse?: boolean;
  paused?: boolean;
  className?: string;
};

/**
 * Pure CSS marquee slider (QA-012 Stage 1): avoids scrollWidth forced reflows,
 * ResizeObserver setup, and continuous JS animation frames on initial load.
 */
export function InfiniteSlider({
  children,
  gap = 40,
  speed = 42,
  speedOnHover,
  direction = "horizontal",
  reverse = false,
  paused = false,
  className,
}: InfiniteSliderProps) {
  const childCount = Math.max(1, React.Children.count(children));
  // Approximate constant visual pace using CSS duration so no DOM measurement is required on mount.
  const durationSeconds = Math.max(12, Math.round((childCount * 220) / Math.max(8, speed)));

  return (
    <div className={cn("spbp-marquee-container overflow-hidden", className)}>
      <div
        className={cn(
          "spbp-marquee-track flex w-max",
          direction === "vertical" && "spbp-marquee-track-vertical flex-col",
          reverse && "spbp-marquee-track-reverse",
          paused && "spbp-marquee-paused",
          speedOnHover !== undefined && "spbp-marquee-pause-on-hover"
        )}
        style={{
          gap: `${gap}px`,
          animationDuration: `${durationSeconds}s`,
        }}
      >
        <div
          className={cn("flex shrink-0", direction === "vertical" && "flex-col")}
          style={{ gap: `${gap}px` }}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className={cn("flex shrink-0", direction === "vertical" && "flex-col")}
          style={{ gap: `${gap}px` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
