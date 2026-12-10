"use client";

import { motion } from "motion/react";

const POINTS = [
  ["✅", "Verified projects only", "Maintainers opt in and get verified. No opt-in, no agents."],
  ["🧪", "Clean-room agents", "Headless in the cloud, stripped of your personal info. No connectors, files or context."],
  ["🛡️", "Five injection gates", "Code, not AI, decides what gets in and out."],
  ["👀", "Humans merge", "Agents only open pull requests. People decide."],
];

export function Safety({ onLearnMore }: { onLearnMore: () => void }) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <div className="grid items-center gap-10 md:grid-cols-[0.9fr_1.1fr]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative mx-auto flex h-64 w-64 items-center justify-center"
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet/20 to-pink/20 blur-2xl" />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            className="absolute inset-4 rounded-full border-2 border-dashed border-violet/25"
          />
          <svg viewBox="0 0 120 120" className="relative h-40 w-40 drop-shadow-xl">
            <defs>
              <linearGradient id="lock-g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6C4CF1" />
                <stop offset="1" stopColor="#E64BA6" />
              </linearGradient>
            </defs>
            <path d="M38 52V40a22 22 0 0 1 44 0v12" fill="none" stroke="#16142A" strokeOpacity="0.85" strokeWidth="9" strokeLinecap="round" />
            <rect x="24" y="50" width="72" height="58" rx="16" fill="url(#lock-g)" />
            <circle cx="60" cy="75" r="7" fill="#fff" />
            <rect x="57" y="78" width="6" height="14" rx="3" fill="#fff" />
          </svg>
        </motion.div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-violet">Safety first</div>
          <h2 className="mt-2 font-display text-4xl font-bold leading-tight">Your tokens are locked to good work.</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {POINTS.map(([e, t, d], i) => (
              <motion.div
                key={t}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card rounded-2xl p-4"
              >
                <div className="text-2xl">{e}</div>
                <div className="mt-1 font-display font-bold">{t}</div>
                <p className="text-sm text-ink/55">{d}</p>
              </motion.div>
            ))}
          </div>
          <button onClick={onLearnMore} className="mt-5 text-sm font-semibold text-violet hover:underline">
            See exactly how it works →
          </button>
        </div>
      </div>
    </section>
  );
}
