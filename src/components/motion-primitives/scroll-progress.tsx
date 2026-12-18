"use client";

import React, { useEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";

export type ScrollProgressProps = {
  className?: string;
  springOptions?: unknown;
  containerRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Lightweight passive rAF scroll progress bar (QA-012 Stage 1): removes global
 * motion useScroll/useSpring hydration overhead from every public route.
 */
export function ScrollProgress({ className, containerRef }: ScrollProgressProps) {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const container = containerRef?.current;
      const scrollTop = container ? container.scrollTop : window.scrollY;
      const maxScroll = container
        ? Math.max(1, container.scrollHeight - container.clientHeight)
        : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      el.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    const target: EventTarget = containerRef?.current ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [containerRef]);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      style={{ transform: "scaleX(0)" }}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-umber via-brass to-brass-soft will-change-transform",
        className
      )}
    />
  );
}
