"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AGENTS, compact, githubAvatar, type Project } from "@/lib/open-donor";

export function DonateSheet({
  project,
  onClose,
  onDonate,
}: {
  project: Project | null;
  onClose: () => void;
  onDonate: (p: Project, tokens: number, agent: string, el: HTMLElement) => void;
}) {
  const [agent, setAgent] = useState(AGENTS[1].id);
  const [sessions, setSessions] = useState(1);
  const a = AGENTS.find((x) => x.id === agent)!;
  const tokens = a.tokens * sessions;
  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={githubAvatar(project.owner)} alt="" className="h-11 w-11 rounded-xl ring-1 ring-ink/5" />
              <div>
                <div className="text-xs text-ink/50">Donate to</div>
                <div className="font-display text-xl font-bold">
                  {project.owner}/{project.repo}
                </div>
              </div>
              <button onClick={onClose} className="ml-auto rounded-full bg-ink/5 px-3 py-1 text-sm text-ink/60">
                ✕
              </button>
            </div>

            <div className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink/40">Pick an agent</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {AGENTS.map((x) => (
                <button
                  key={x.id}
                  onClick={() => setAgent(x.id)}
                  className={`rounded-2xl border-2 p-3 text-left transition ${agent === x.id ? "border-violet bg-violet/5" : "border-ink/5 hover:border-ink/15"}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: x.colour }} />
                    <span className="font-display font-bold">Claude {x.name}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-ink/50">
                    {x.tag} · {compact(x.tokens)} tokens a session
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink/40">Sessions</div>
              <div className="flex items-center gap-3">
                <button onClick={() => setSessions((s) => Math.max(1, s - 1))} className="h-9 w-9 rounded-full bg-ink/5 text-lg font-bold">
                  −
                </button>
                <span className="w-6 text-center font-mono text-lg font-bold">{sessions}</span>
                <button onClick={() => setSessions((s) => Math.min(10, s + 1))} className="h-9 w-9 rounded-full bg-ink/5 text-lg font-bold">
                  +
                </button>
              </div>
            </div>

            <button
              onClick={(e) => {
                onDonate(project, tokens, a.id, e.currentTarget);
                onClose();
              }}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-violet to-pink py-4 font-display text-lg font-bold text-white shadow-lg shadow-violet/30 transition hover:scale-[1.01] active:scale-95"
            >
              Donate {compact(tokens)} tokens 💜
            </button>
            <p className="mt-2 text-center text-[11px] text-ink/40">Demo: pledges are recorded, no real model spend happens.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
