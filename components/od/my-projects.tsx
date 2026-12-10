"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { compact } from "@/lib/open-donor";

const ISSUES = [
  { n: 1482, title: "Flaky test in CLI parser on Windows", label: true, status: "PR #1490 open" },
  { n: 1477, title: "Add type hints to config loader", label: true, status: "Agent working" },
  { n: 1469, title: "Docs: example for custom plugins is outdated", label: false, status: "" },
  { n: 1455, title: "Crash when config file is empty", label: false, status: "" },
];

export function MyProjects() {
  const [issues, setIssues] = useState(ISSUES);
  const used = 7_400_000;
  const cap = 20_000_000;
  return (
    <div>
      <div className="card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://cdn.simpleicons.org/github" alt="" className="h-6 w-6" />
            <div>
              <div className="font-display text-xl font-bold">your-org/your-repo</div>
              <div className="text-xs text-ink/50">Verified ✅ · monthly cap {compact(cap)} tokens</div>
            </div>
          </div>
          <span className="rounded-full bg-ink/5 px-2.5 py-1 text-[11px] font-semibold text-ink/50">Demo dashboard</span>
        </div>
        <div className="mt-4 flex justify-between text-xs font-semibold">
          <span>{compact(used)} tokens used this month</span>
          <span className="text-ink/40">{compact(cap - used)} left</span>
        </div>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/5">
          <div className="h-full rounded-full bg-gradient-to-r from-violet to-pink" style={{ width: `${(used / cap) * 100}%` }} />
        </div>
      </div>

      <div className="card mt-4 rounded-3xl p-6">
        <div className="font-display text-lg font-bold">Set tasks for agents</div>
        <p className="text-sm text-ink/50">Toggle agent-ok on an issue to let donated agent sessions pick it up. You review every pull request.</p>
        <ul className="mt-4 divide-y divide-ink/5">
          {issues.map((i) => (
            <li key={i.n} className="flex items-center gap-3 py-3">
              <span className="font-mono text-xs text-ink/40">#{i.n}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{i.title}</div>
                {i.label && <div className="text-xs text-lime">{i.status || "Queued for an agent"}</div>}
              </div>
              <button
                onClick={() => setIssues((all) => all.map((x) => (x.n === i.n ? { ...x, label: !x.label } : x)))}
                className={`relative h-7 w-12 rounded-full transition ${i.label ? "bg-violet" : "bg-ink/15"}`}
                aria-label="Toggle agent-ok"
              >
                <motion.span layout className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow ${i.label ? "right-1" : "left-1"}`} />
              </button>
              <span className="w-16 text-[11px] font-semibold text-ink/50">agent-ok</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
