"use client";

import {
  motion,
  useInView,
  useReducedMotion,
  type Transition,
  type UseInViewOptions,
  type Variant,
} from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type InViewProps = {
  children: React.ReactNode;
  variants?: {
    hidden: Variant;
    visible: Variant;
  };
  transition?: Transition;
  viewOptions?: UseInViewOptions;
  as?: "div" | "section" | "article" | "span" | "li" | "aside";
  once?: boolean;
  className?: string;
};

const defaultVariants = {
  hidden: { opacity: 0, y: 4 },
  visible: { opacity: 1, y: 0 },
};

export function InView({
  children,
  variants = defaultVariants,
  transition = { duration: 0.15, ease: [0.22, 1, 0.36, 1] },
  viewOptions = { margin: "0px 0px 80px 0px" },
  as = "div",
  once = true,
  className,
}: InViewProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const isInView = useInView(ref, { ...viewOptions, once });
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (el && el.getBoundingClientRect().top < window.innerHeight + 80) {
      setRevealed(true);
    }
  }, [prefersReduced]);

  useEffect(() => {
    if (isInView) {
      setRevealed(true);
    }
  }, [isInView]);

  const shouldShow = Boolean(prefersReduced || isInView || (once && revealed));
  const MotionComponent = motion[as] as typeof motion.div;

  return (
    <MotionComponent
      ref={ref}
      initial={prefersReduced ? false : "hidden"}
      animate={shouldShow ? "visible" : "hidden"}
      variants={variants}
      transition={prefersReduced ? { duration: 0 } : transition}
      className={cn("motion-reduce:!opacity-100 motion-reduce:!transform-none", className)}
    >
      {children}
    </MotionComponent>
  );
}
