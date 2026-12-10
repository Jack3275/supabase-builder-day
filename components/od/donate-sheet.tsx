"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import confetti from "canvas-confetti";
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
  const [agent, setAgent] = useState(AGENTS[0].id);
  const [sessions, setSessions] = useState(1);
  const [user, setUser] = useState<string | null>(null);
  const [gate, setGate] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const supabase = createClient();
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user?.email ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  async function auth(mode: "in" | "up") {
    setMsg("");
    const form = document.getElementById("od-login") as HTMLFormElement | null;
    const fd = form ? new FormData(form) : null;
    const em = String(fd?.get("email") ?? email).trim();
    const pw = String(fd?.get("password") ?? password);
    if (!em || !pw) return setMsg("Enter your email and a password.");
    const res =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email: em, password: pw })
        : await supabase.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: window.location.origin } });
    if (res.error) return setMsg(res.error.message);
    if (!res.data.session) return setMsg("Check your email to confirm, then log in.");
    setUser(res.data.user?.email ?? em);
    setGate(false);
    // Logged in: make the donation straight away, which celebrates again.
    if (project) {
      onDonate(project, tokens, a.id, document.body);
      onClose();
    }
  }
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
                <a href={`https://github.com/${project.owner}/${project.repo}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-display text-xl font-bold hover:underline">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://cdn.simpleicons.org/github" alt="GitHub" className="h-4 w-4" />
                  {project.owner}/{project.repo}
                </a>
              </div>
              <button onClick={onClose} className="ml-auto rounded-full bg-ink/5 px-3 py-1 text-sm text-ink/60">
                ✕
              </button>
            </div>

            <div className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink/40">Pick an agent to donate</div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {AGENTS.map((x) => (
                <button
                  key={x.id}
                  disabled={x.soon}
                  onClick={() => setAgent(x.id)}
                  className={`relative flex flex-col items-start rounded-2xl border-2 p-3 text-left transition ${
                    x.soon ? "cursor-not-allowed border-dashed border-ink/10 opacity-60" : agent === x.id ? "border-violet bg-violet/5" : "border-ink/5 hover:border-ink/15"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.logo} alt="" className="h-7 w-7 rounded-md" />
                  <span className="mt-2 font-display text-sm font-bold leading-tight">{x.name}</span>
                  <span className="text-[11px] text-ink/50">{x.soon ? "Coming soon" : `${compact(x.tokens)} tokens`}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/50">
              {a.brand} · {a.tag}
            </p>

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

            {gate && !user ? (
              <form id="od-login" onSubmit={(e) => { e.preventDefault(); auth("in"); }} className="mt-6 rounded-2xl bg-violet/5 p-4">
                <div className="font-display text-lg font-bold">🎉 Nearly there! Log in to donate</div>
                <p className="text-xs text-ink/50">Donations are tied to your account so your XP, badges and rank are yours.</p>
                <input name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" className="mt-3 w-full rounded-xl bg-white px-3 py-2.5 outline-none ring-1 ring-ink/10" />
                <input name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" className="mt-2 w-full rounded-xl bg-white px-3 py-2.5 outline-none ring-1 ring-ink/10" />
                {msg && <p className="mt-2 text-xs text-pink">{msg}</p>}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-[#1C1C1C] py-2.5 text-sm font-bold text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="https://cdn.simpleicons.org/supabase" alt="" className="h-4 w-4" /> Log in with Supabase
                  </button>
                  <button type="button" onClick={() => auth("up")} className="rounded-xl bg-white py-2.5 text-sm font-bold ring-1 ring-ink/10">Create account</button>
                </div>
                <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-ink/40">🔒 Secured by Supabase Auth</p>
              </form>
            ) : (
            <button
              onClick={(e) => {
                if (!user) {
                  confetti({ particleCount: 90, spread: 80, origin: { y: 0.7 }, colors: ["#6C4CF1", "#E64BA6", "#FF8A3D", "#FFB020"] });
                  setGate(true);
                  return;
                }
                onDonate(project, tokens, a.id, e.currentTarget);
                onClose();
              }}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-violet to-pink py-4 font-display text-lg font-extrabold tracking-wide text-white [text-shadow:0_1px_2px_rgba(22,20,42,0.35)] shadow-lg shadow-violet/30 transition hover:scale-[1.01] active:scale-95"
            >
              Donate {compact(tokens)} tokens
            </button>
            )}
            {user && <p className="mt-2 text-center text-[11px] text-ink/50">Logged in as {user}</p>}
            <p className="mt-2 text-center text-[11px] text-ink/40">Demo: pledges are recorded, no real model spend happens.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
