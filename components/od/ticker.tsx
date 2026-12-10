"use client";

import { useEffect } from "react";
import { motion, useSpring, useTransform } from "motion/react";

export function Ticker({ value, className }: { value: number; className?: string }) {
  const spring = useSpring(value, { stiffness: 60, damping: 18 });
  const text = useTransform(spring, (v) => Math.round(v).toLocaleString("en-GB"));
  useEffect(() => {
    spring.set(value);
  }, [spring, value]);
  return <motion.span className={className}>{text}</motion.span>;
}
