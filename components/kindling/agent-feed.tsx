"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@/lib/kindling";

const ACTIONS = [
  "opened PR #{n} on {r}",
  "picked up agent-ok issue #{n} in {r}",
  "passed the output gate on {r}",
  "checker flagged issue #{n} in {r}, skipped",
  "PR #{n} merged by a maintainer on {r}",
  "spent {t} tokens fixing a flaky test in {r}",
];

function line(projects: Project[]) {
  const p = projects[Math.floor(Math.random() * projects.length)];
  const a = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
  return a
    .replace("{n}", String(Math.floor(Math.random() * 9000 + 1000)))
    .replace("{r}", `${p?.owner}/${p?.repo}`)
    .replace("{t}", (Math.floor(Math.random() * 40) * 1000 + 2000).toLocaleString("en-GB"));
}

export function AgentFeed({ projects }: { projects: Project[] }) {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    let id = 0;
    setItems([0, 1, 2].map(() => ({ id: id++, text: line(projects) })));
    const t = setInterval(() => setItems((prev) => [{ id: id++, text: line(projects) }, ...prev].slice(0, 4)), 2600);
    return () => clearInterval(t);
  }, [projects]);
  return (
    <div className="glass rounded-2xl p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-mint">
          <span className="h-1.5 w-1.5 rounded-full bg-mint" /> agents online
        </span>
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-mute">Simulated for demo</span>
      </div>
      <ul className="space-y-1 overflow-hidden">
        <AnimatePresence initial={false}>
          {items.map((i) => (
            <motion.li
              key={i.id}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="truncate font-mono text-[11px] text-ash/80"
            >
              <span className="text-ember">›</span> agent {i.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
