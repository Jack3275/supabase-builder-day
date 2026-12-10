"use client";

import { useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { createClient } from "@/lib/supabase/client";
import { THEMES, THEME_EMOJI, compact } from "@/lib/open-donor";

const CAPS = [5_000_000, 20_000_000, 50_000_000, 100_000_000];

export function Register() {
  const [repo, setRepo] = useState("");
  const [maintainer, setMaintainer] = useState("");
  const [theme, setTheme] = useState(THEMES[0]);
  const [cap, setCap] = useState(CAPS[1]);
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const url = repo.trim().replace(/\/$/, "").replace(/^github\.com/, "https://github.com");
    const { error } = await createClient()
      .from("project_applications")
      .insert({ repo_url: url, maintainer: maintainer.trim().replace(/^@/, ""), theme, monthly_cap: cap });
    if (error) {
      setError(error.message.includes("check") ? "That doesn't look like a GitHub repo URL (https://github.com/owner/repo)." : error.message);
      setState("error");
      return;
    }
    setState("done");
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ["#6C4CF1", "#E64BA6", "#FF8A3D", "#22C55E"] });
  }

  if (state === "done") {
    return (
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card mx-auto max-w-xl rounded-3xl p-8 text-center">
        <div className="text-5xl">🎉</div>
        <div className="mt-3 font-display text-2xl font-bold">You&apos;re in the queue</div>
        <p className="mt-2 text-ink/60">
          We&apos;ll verify you maintain <span className="font-semibold text-ink">{repo}</span>. Once verified, label issues <code className="rounded bg-ink/5 px-1.5">agent-ok</code> and
          donated agent sessions will start opening pull requests for you to review.
        </p>
        <div className="mt-4 inline-flex rounded-full bg-sun/20 px-3 py-1 text-sm font-semibold text-orange">Status: pending verification</div>
      </motion.div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="font-display text-3xl font-bold">Get agent help for your project</div>
        <p className="mt-2 text-ink/60">Maintainers opt in, get verified, and choose exactly which issues agents may touch. You stay in control of every merge.</p>
        <ul className="mt-5 space-y-3 text-sm">
          {[
            ["✅", "Verify you maintain the repo (GitHub App install proves admin rights)"],
            ["🏷️", "Label issues agent-ok. Only those are ever picked up"],
            ["🎚️", "Set a monthly token cap. Agents stop when it's reached"],
            ["👀", "Review every pull request. Ban the bot in one click"],
          ].map(([e, t]) => (
            <li key={t} className="flex gap-3">
              <span className="text-lg">{e}</span>
              <span className="text-ink/70">{t}</span>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={submit} className="card space-y-4 rounded-3xl p-6">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink/40">GitHub repo</span>
          <div className="mt-1 flex items-center gap-2 rounded-xl bg-ink/5 px-3 ring-violet/40 focus-within:ring-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://cdn.simpleicons.org/github" alt="" className="h-4 w-4" />
            <input required value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="https://github.com/owner/repo" className="w-full bg-transparent py-3 outline-none" />
          </div>
        </label>
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink/40">Your GitHub username</span>
          <input
            required
            value={maintainer}
            onChange={(e) => setMaintainer(e.target.value)}
            placeholder="maintainer"
            className="mt-1 w-full rounded-xl bg-ink/5 px-3 py-3 outline-none ring-violet/40 focus:ring-2"
          />
        </label>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-ink/40">Theme</span>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {THEMES.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setTheme(t)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${theme === t ? "bg-ink text-white" : "bg-ink/5 text-ink/60"}`}
              >
                {THEME_EMOJI[t]} {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-ink/40">Monthly token cap</span>
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {CAPS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setCap(c)}
                className={`rounded-xl py-2 font-mono text-sm font-bold ${cap === c ? "bg-violet text-white" : "bg-ink/5 text-ink/60"}`}
              >
                {compact(c)}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm text-ink/70">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
          Agents may only work on issues I label <code className="rounded bg-ink/5 px-1">agent-ok</code>, and I review every pull request.
        </label>
        {state === "error" && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={!agree || state === "sending"}
          className="w-full rounded-2xl bg-gradient-to-r from-violet to-pink py-3.5 font-display font-bold text-white shadow-lg shadow-violet/30 transition enabled:hover:scale-[1.01] disabled:opacity-40"
        >
          {state === "sending" ? "Registering…" : "Register my project"}
        </button>
      </form>
    </div>
  );
}
