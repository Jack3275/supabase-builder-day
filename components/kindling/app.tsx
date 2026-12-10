"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { createClient } from "@/lib/supabase/client";
import {
  DEMO_CITIES,
  LANG_COLOURS,
  compact,
  formatTokens,
  randomDonorName,
  type Pledge,
  type Project,
} from "@/lib/kindling";
import { Globe } from "./globe";
import { Ticker } from "./ticker";
import { Flame } from "./flame";
import { AgentFeed } from "./agent-feed";
import { HowItWorks } from "./how-it-works";

const MIN = 100;
const MAX = 100_000;
const toTokens = (s: number) => Math.round(Math.pow(10, Math.log10(MIN) + (s / 100) * (Math.log10(MAX) - Math.log10(MIN))) / 100) * 100 || MIN;

export function KindlingApp({ initialProjects, initialPledges }: { initialProjects: Project[]; initialPledges: Pledge[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [projects] = useState(initialProjects);
  const [pledges, setPledges] = useState(initialPledges);
  const [donor, setDonor] = useState<{ name: string; city: (typeof DEMO_CITIES)[number] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("kindling-donor");
    if (saved) setDonor(JSON.parse(saved));
  }, []);

  // Realtime: every pledge from any device lands here.
  useEffect(() => {
    const channel = supabase
      .channel("pledges-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pledges" }, (payload) => {
        const p = payload.new as Pledge;
        setPledges((prev) => (prev.some((x) => x.id === p.id) ? prev : [p, ...prev]));
        setToast(`${p.donor_name} from ${p.donor_city} just lit ${formatTokens(p.tokens)} tokens`);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const total = pledges.reduce((s, p) => s + p.tokens, 0);
  const byProject = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of pledges) m.set(p.project_id, (m.get(p.project_id) ?? 0) + p.tokens);
    return m;
  }, [pledges]);
  const maxProject = Math.max(1, ...byProject.values());

  const donors = useMemo(() => {
    const m = new Map<string, { name: string; city: string; tokens: number; count: number }>();
    for (const p of pledges) {
      const d = m.get(p.donor_name) ?? { name: p.donor_name, city: p.donor_city, tokens: 0, count: 0 };
      d.tokens += p.tokens;
      d.count += 1;
      m.set(p.donor_name, d);
    }
    return [...m.values()].sort((a, b) => b.tokens - a.tokens).slice(0, 8);
  }, [pledges]);

  const projectRanks = useMemo(
    () => [...projects].map((p) => ({ ...p, tokens: byProject.get(p.id) ?? 0 })).sort((a, b) => b.tokens - a.tokens),
    [projects, byProject],
  );

  function becomeDonor() {
    const d = { name: randomDonorName(), city: DEMO_CITIES[Math.floor(Math.random() * DEMO_CITIES.length)] };
    localStorage.setItem("kindling-donor", JSON.stringify(d));
    setDonor(d);
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
  }

  async function donate(project: Project, tokens: number, el: HTMLElement) {
    let d = donor;
    if (!d) {
      d = { name: randomDonorName(), city: DEMO_CITIES[Math.floor(Math.random() * DEMO_CITIES.length)] };
      localStorage.setItem("kindling-donor", JSON.stringify(d));
      setDonor(d);
    }
    const r = el.getBoundingClientRect();
    confetti({
      particleCount: 90,
      spread: 70,
      startVelocity: 35,
      origin: { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight },
      colors: ["#FF6A2B", "#FFC857", "#FF3D81", "#F5F1EA"],
    });
    const { data, error } = await supabase
      .from("pledges")
      .insert({
        donor_name: d.name,
        donor_city: d.city.city,
        donor_lat: d.city.lat + (Math.random() - 0.5) * 0.4,
        donor_lng: d.city.lng + (Math.random() - 0.5) * 0.4,
        project_id: project.id,
        tokens,
      })
      .select()
      .single();
    if (error) {
      setToast(`That one fizzled: ${error.message}`);
      return;
    }
    setPledges((prev) => (prev.some((x) => x.id === data.id) ? prev : [data as Pledge, ...prev]));
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-ink/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <a href="#" className="flex items-center gap-2">
            <Flame />
            <span className="font-display text-xl font-bold tracking-tight">kindling</span>
          </a>
          <div className="hidden gap-6 text-sm text-mute md:flex">
            <a href="#projects" className="hover:text-ash">Projects</a>
            <a href="#leaderboards" className="hover:text-ash">Leaderboards</a>
            <a href="#how" className="hover:text-ash">How it works</a>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-mute">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
            </span>
            live
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-20">
        <div className="ember-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="z-10 order-2 pb-10 lg:order-1 lg:pb-0">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-ember/30 bg-ember/10 px-3 py-1 font-mono text-xs text-gold">
              Patreon for open source, paid in agent tokens
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
              Light up open source with your <span className="flame-text">spare tokens</span>.
            </h1>
            <p className="mt-5 max-w-md text-lg text-mute">
              Pledge the AI agent tokens you won&apos;t use. Agents spend them on issues maintainers have opted in, and open
              pull requests for humans to review.
            </p>
            <div className="mt-8">
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-mute">tokens donated</div>
              <Ticker value={total} className="font-mono text-5xl font-bold text-gold drop-shadow-[0_0_24px_rgba(255,106,43,0.55)] sm:text-6xl" />
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={becomeDonor}
                className="rounded-xl bg-gradient-to-r from-ember to-spark px-6 py-3 font-display font-semibold text-ash shadow-[0_0_30px_rgba(255,106,43,0.45)] transition hover:scale-[1.03]"
              >
                {donor ? `Fuel the fire as ${donor.name}` : "Fuel the fire"}
              </button>
              <a href="#how" className="rounded-xl border border-white/10 px-6 py-3 font-display font-semibold text-ash/90 hover:bg-white/5">
                How it works
              </a>
            </div>
            <p className="mt-3 text-xs text-mute">No sign-up needed: you&apos;ll donate as a demo donor.</p>
          </div>
          <div className="relative order-1 mx-auto w-full max-w-[620px] lg:order-2">
            <Globe pledges={pledges} projects={projects} />
            <div className="absolute bottom-2 right-0 hidden w-72 sm:block">
              <AgentFeed projects={projects} />
            </div>
          </div>
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <SectionTitle kicker="Opted-in projects" title="Pick a fire to feed" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} tokens={byProject.get(p.id) ?? 0} max={maxProject} onDonate={donate} />
          ))}
        </div>
      </section>

      {/* Leaderboards */}
      <section id="leaderboards" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20">
        <SectionTitle kicker="Updated live" title="Leaderboards" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Board title="Top donors">
            {donors.map((d, i) => (
              <Row key={d.name} rank={i} label={d.name} sub={`${d.city} · ${d.count} pledge${d.count > 1 ? "s" : ""}`} value={d.tokens} highlight={d.name === donor?.name} />
            ))}
          </Board>
          <Board title="Top projects">
            {projectRanks.map((p, i) => (
              <Row key={p.id} rank={i} label={`${p.owner}/${p.repo}`} sub={p.language} value={p.tokens} />
            ))}
          </Board>
        </div>
      </section>

      <HowItWorks />

      <footer className="border-t border-white/5 py-10 text-center text-xs text-mute">
        <div className="mb-2 flex items-center justify-center gap-2">
          <Flame className="h-4 w-4" /> kindling · built at Supabase Builder Day London with Supabase Auth, Database and Realtime
        </div>
        Includes demo data. Agent activity and token spend are simulated for the demo.
      </footer>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="glass fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 font-mono text-sm text-gold shadow-[0_0_30px_rgba(255,106,43,0.35)]"
          >
            🔥 {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-8">
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-ember">{kicker}</div>
      <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{title}</h2>
    </div>
  );
}

function ProjectCard({
  project,
  tokens,
  max,
  onDonate,
}: {
  project: Project;
  tokens: number;
  max: number;
  onDonate: (p: Project, tokens: number, el: HTMLElement) => void;
}) {
  const [slider, setSlider] = useState(55);
  const amount = toTokens(slider);
  return (
    <motion.div whileHover={{ y: -4 }} className="glass flex flex-col rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-mute">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLOURS[project.language] ?? "#8C86A0" }} />
          {project.language}
        </div>
        <div className="font-mono text-xs text-mute">★ {compact(project.stars)}</div>
      </div>
      <div className="mt-3 font-mono text-xs text-mute">{project.owner}/</div>
      <div className="font-display text-xl font-bold">{project.repo}</div>
      {project.opt_in_only && (
        <span className="mt-1 w-fit rounded-full bg-spark/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-spark">opt-in only</span>
      )}
      <p className="mt-2 line-clamp-2 text-sm text-mute">{project.description}</p>
      <div className="mt-4">
        <div className="mb-1 flex justify-between font-mono text-[11px] text-mute">
          <span>heat</span>
          <Ticker value={tokens} className="text-gold" />
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-ember via-gold to-spark"
            animate={{ width: `${Math.max(4, (tokens / max) * 100)}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 18 }}
          />
        </div>
      </div>
      <div className="mt-auto pt-5">
        <input
          type="range"
          min={0}
          max={100}
          value={slider}
          onChange={(e) => setSlider(Number(e.target.value))}
          className="kindle w-full"
          style={{ ["--fill" as string]: `${slider}%` }}
          aria-label={`Tokens to donate to ${project.repo}`}
        />
        <button
          onClick={(e) => onDonate(project, amount, e.currentTarget)}
          className="mt-3 w-full rounded-xl bg-ember/90 py-2.5 font-display text-sm font-semibold text-ink transition hover:bg-gold active:scale-95"
        >
          Donate {formatTokens(amount)} tokens
        </button>
      </div>
    </motion.div>
  );
}

function Board({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 font-display text-lg font-bold">{title}</div>
      <ul className="space-y-1.5">{children}</ul>
    </div>
  );
}

function Row({ rank, label, sub, value, highlight }: { rank: number; label: string; sub: string; value: number; highlight?: boolean }) {
  return (
    <motion.li
      layout
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 ${highlight ? "bg-ember/15 ring-1 ring-ember/40" : "bg-white/[0.02]"}`}
    >
      <span className="w-6 text-center font-mono text-sm text-mute">{rank < 3 ? <Flame className="mx-auto h-5 w-5" /> : rank + 1}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{label}</div>
        <div className="truncate text-xs text-mute">{sub}</div>
      </div>
      <Ticker value={value} className="font-mono text-sm text-gold" />
    </motion.li>
  );
}
