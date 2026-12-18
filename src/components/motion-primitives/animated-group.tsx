"use client";

import { motion, useInView, useReducedMotion, type Variants } from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type PresetType =
  | "fade"
  | "slide"
  | "scale"
  | "blur"
  | "blur-slide";

export type AnimatedGroupProps = {
  children: React.ReactNode;
  className?: string;
  itemClassName?: string;
  variants?: {
    container?: Variants;
    item?: Variants;
  };
  preset?: PresetType;
  as?: "div" | "ul" | "ol" | "section";
  asChild?: "div" | "li" | "span";
  viewportOnce?: boolean;
};

const defaultContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025,
    },
  },
};

const presetItemVariants: Record<PresetType, Variants> = {
  fade: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
    },
  },
  slide: {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
    },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.97 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
    },
  },
  blur: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
    },
  },
  "blur-slide": {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
    },
  },
};

export function AnimatedGroup({
  children,
  className,
  itemClassName,
  variants,
  preset = "blur-slide",
  as = "div",
  asChild = "div",
  viewportOnce = true,
}: AnimatedGroupProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const isInView = useInView(ref, {
    once: viewportOnce,
    amount: "some",
    margin: "0px 0px 40px 0px",
  });
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (el && el.getBoundingClientRect().top < window.innerHeight + 40) {
      setRevealed(true);
    }
  }, [prefersReduced]);

  useEffect(() => {
    if (isInView) {
      setRevealed(true);
    }
  }, [isInView]);

  const shouldShow = Boolean(prefersReduced || isInView || (viewportOnce && revealed));
  const containerVariants = variants?.container ?? defaultContainerVariants;
  const itemVariants = variants?.item ?? presetItemVariants[preset];

  const MotionContainer = motion[as] as typeof motion.div;
  const MotionChild = motion[asChild] as typeof motion.div;

  return (
    <MotionContainer
      ref={ref}
      initial={prefersReduced ? false : "hidden"}
      animate={shouldShow ? "visible" : "hidden"}
      variants={containerVariants}
      className={cn("motion-reduce:!opacity-100 motion-reduce:!transform-none", className)}
    >
      {React.Children.map(children, (child, index) => (
        <MotionChild
          key={index}
          variants={itemVariants}
          className={cn("motion-reduce:!opacity-100 motion-reduce:!transform-none", itemClassName)}
        >
          {child}
        </MotionChild>
      ))}
    </MotionContainer>
  );
}
