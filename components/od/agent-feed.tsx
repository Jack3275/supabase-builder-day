"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@/lib/open-donor";

const ACTIONS = [
  "opened PR #{n} on {r}",
  "picked up agent-ok issue #{n} in {r}",
  "passed the output gate on {r}",
  "PR #{n} merged by a maintainer on {r}",
  "fixed a flaky test in {r}",
];

function line(projects: Project[]) {
  const p = projects[Math.floor(Math.random() * projects.length)];
  const a = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
  return a.replace("{n}", String(Math.floor(Math.random() * 9000 + 1000))).replace("{r}", `${p?.owner}/${p?.repo}`);
}

export function AgentFeed({ projects }: { projects: Project[] }) {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    let id = 0;
    setItems([0, 1, 2].map(() => ({ id: id++, text: line(projects) })));
    const t = setInterval(() => setItems((prev) => [{ id: id++, text: line(projects) }, ...prev].slice(0, 3)), 3000);
    return () => clearInterval(t);
  }, [projects]);
  return (
    <div className="card rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-lime">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-60" />
            <span className="relative h-2 w-2 rounded-full bg-lime" />
          </span>
          Agents at work
        </span>
        <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-medium text-ink/50">Simulated for demo</span>
      </div>
      <ul className="h-[62px] space-y-1.5 overflow-hidden">
        <AnimatePresence initial={false}>
          {items.map((i) => (
            <motion.li
              key={i.id}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="truncate font-mono text-[11px] text-ink/70"
            >
              🤖 {i.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
