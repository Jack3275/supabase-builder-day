"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { createClient } from "@/lib/supabase/client";
import {
  BADGES,
  DEMO_CITIES,
  LANG_COLOURS,
  PROJECT_GOAL,
  XP_PER_TOKEN,
  avatarColour,
  compact,
  earnedBadges,
  formatTokens,
  levelFor,
  randomDonorName,
  type Pledge,
  type Project,
} from "@/lib/open-donor";
import { Ticker } from "./ticker";
import { Avatar, Logo } from "./logo";
import { AgentFeed } from "./agent-feed";
import { HowItWorks } from "./how-it-works";

type Tab = "projects" | "leaderboards" | "how";
type Donor = { name: string; city: (typeof DEMO_CITIES)[number] };
type Pop = { id: number; x: number; y: number; text: string };

const AMOUNTS = [1_000, 5_000, 25_000];
const COLOURS = ["#6C4CF1", "#E64BA6", "#FF8A3D", "#FFB020", "#22C55E"];

export function OpenDonorApp({ initialProjects, initialPledges }: { initialProjects: Project[]; initialPledges: Pledge[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [projects] = useState(initialProjects);
  const [pledges, setPledges] = useState(initialPledges);
  const [donor, setDonor] = useState<Donor | null>(null);
  const [tab, setTab] = useState<Tab>("projects");
  const [toast, setToast] = useState<{ id: number; text: string; big?: boolean } | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);
  const popId = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem("open-donor");
    if (saved) setDonor(JSON.parse(saved));
  }, []);

  // Realtime: every pledge from any device lands here.
  useEffect(() => {
    const channel = supabase
      .channel("pledges-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pledges" }, (payload) => {
        const p = payload.new as Pledge;
        setPledges((prev) => (prev.some((x) => x.id === p.id) ? prev : [p, ...prev]));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.big ? 3500 : 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const total = pledges.reduce((s, p) => s + p.tokens, 0);
  const byProject = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of pledges) m.set(p.project_id, (m.get(p.project_id) ?? 0) + p.tokens);
    return m;
  }, [pledges]);

  const ranked = useMemo(
    () => [...projects].map((p) => ({ ...p, tokens: byProject.get(p.id) ?? 0 })).sort((a, b) => b.tokens - a.tokens),
    [projects, byProject],
  );

  const donors = useMemo(() => {
    const m = new Map<string, { name: string; city: string; tokens: number; count: number }>();
    for (const p of pledges) {
      const d = m.get(p.donor_name) ?? { name: p.donor_name, city: p.donor_city, tokens: 0, count: 0 };
      d.tokens += p.tokens;
      d.count += 1;
      m.set(p.donor_name, d);
    }
    return [...m.values()].sort((a, b) => b.tokens - a.tokens);
  }, [pledges]);

  const topBacker = useMemo(() => {
    const m = new Map<number, Map<string, number>>();
    for (const p of pledges) {
      const inner = m.get(p.project_id) ?? new Map();
      inner.set(p.donor_name, (inner.get(p.donor_name) ?? 0) + p.tokens);
      m.set(p.project_id, inner);
    }
    const out = new Map<number, string>();
    for (const [id, inner] of m) out.set(id, [...inner.entries()].sort((a, b) => b[1] - a[1])[0][0]);
    return out;
  }, [pledges]);

  const mine = useMemo(() => (donor ? pledges.filter((p) => p.donor_name === donor.name) : []), [pledges, donor]);
  const myTokens = mine.reduce((s, p) => s + p.tokens, 0);
  const xp = Math.floor(myTokens * XP_PER_TOKEN);
  const lvl = levelFor(xp);
  const badges = earnedBadges(mine);
  const myRank = donor ? donors.findIndex((d) => d.name === donor.name) + 1 : 0;

  function ensureDonor() {
    if (donor) return donor;
    const d = { name: randomDonorName(), city: DEMO_CITIES[Math.floor(Math.random() * DEMO_CITIES.length)] };
    localStorage.setItem("open-donor", JSON.stringify(d));
    setDonor(d);
    return d;
  }

  async function donate(project: Project, tokens: number, el: HTMLElement) {
    const d = ensureDonor();
    const r = el.getBoundingClientRect();
    const id = popId.current++;
    setPops((p) => [...p, { id, x: r.left + r.width / 2, y: r.top, text: `+${Math.floor(tokens * XP_PER_TOKEN)} XP` }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
    confetti({
      particleCount: 40,
      spread: 55,
      startVelocity: 28,
      scalar: 0.8,
      origin: { x: (r.left + r.width / 2) / window.innerWidth, y: r.top / window.innerHeight },
      colors: COLOURS,
    });

    const beforeLevel = levelFor(Math.floor(myTokens * XP_PER_TOKEN)).level;
    const beforeBadges = earnedBadges(mine);

    const { data, error } = await supabase
      .from("pledges")
      .insert({
        donor_name: d.name,
        donor_city: d.city.city,
        donor_lat: d.city.lat,
        donor_lng: d.city.lng,
        project_id: project.id,
        tokens,
      })
      .select()
      .single();
    if (error) {
      setToast({ id: Date.now(), text: `Hmm, that didn't go through: ${error.message}` });
      return;
    }
    setPledges((prev) => (prev.some((x) => x.id === data.id) ? prev : [data as Pledge, ...prev]));

    const newMine = [...mine, data as Pledge];
    const afterTokens = newMine.reduce((s, p) => s + p.tokens, 0);
    const afterLevel = levelFor(Math.floor(afterTokens * XP_PER_TOKEN)).level;
    const newBadge = BADGES.find((b) => earnedBadges(newMine).has(b.id) && !beforeBadges.has(b.id));
    if (newBadge) {
      bigConfetti();
      setToast({ id: Date.now(), text: `${newBadge.emoji} Badge unlocked: ${newBadge.name}`, big: true });
    } else if (afterLevel > beforeLevel) {
      bigConfetti();
      setToast({ id: Date.now(), text: `🎉 Level up! You're now level ${afterLevel}`, big: true });
    } else {
      setToast({ id: Date.now(), text: `💜 ${formatTokens(tokens)} tokens to ${project.repo}` });
    }
  }

  return (
    <main className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-[#F7F6F2]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="font-display text-lg font-bold tracking-tight">Open Donor</span>
          </div>
          <PlayerChip donor={donor} level={lvl.level} progress={lvl.progress} />
        </div>
      </header>

      {/* Hero */}
      <section className="dots">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-[1.25fr_1fr] md:py-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet shadow-sm ring-1 ring-violet/15">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-lime" />
              </span>
              Live now
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Donate your spare tokens to the <span className="grad-text">greater good</span> of open source.
            </h1>
            <p className="mt-4 max-w-lg text-lg text-ink/60">
              Your unused AI agent tokens fix real issues in projects that opted in. Earn XP, unlock badges and climb the leaderboard.
            </p>
            <div className="mt-8 flex flex-wrap items-end gap-8">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-ink/40">Tokens donated</div>
                <Ticker value={total} className="font-mono text-4xl font-bold sm:text-5xl" />
              </div>
              <Stat label="Donors" value={donors.length} />
              <Stat label="Projects" value={projects.length} />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <PlayerCard
              donor={donor}
              onStart={() => {
                ensureDonor();
                bigConfetti();
              }}
              xp={xp}
              lvl={lvl}
              badges={badges}
              rank={myRank}
              tokens={myTokens}
            />
            <AgentFeed projects={projects} />
          </div>
        </div>
      </section>

      <LiveStrip pledges={pledges.slice(0, 12)} projects={projects} />

      {/* Tabs */}
      <div className="mx-auto max-w-5xl px-5">
        <div className="mt-10 flex justify-center">
          <div className="inline-flex rounded-2xl bg-white p-1 shadow-sm ring-1 ring-ink/5">
            {(
              [
                ["projects", "🚀 Projects"],
                ["leaderboards", "🏆 Leaderboards"],
                ["how", "💡 How it works"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className="relative rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:px-6"
              >
                {tab === id && (
                  <motion.span layoutId="tab" className="absolute inset-0 rounded-xl bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                )}
                <span className={`relative ${tab === id ? "text-white" : "text-ink/60"}`}>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-8"
          >
            {tab === "projects" && (
              <div className="flex flex-col gap-3">
                {ranked.map((p, i) => (
                  <ProjectRow key={p.id} project={p} rank={i} tokens={p.tokens} backer={topBacker.get(p.id)} onDonate={donate} />
                ))}
              </div>
            )}
            {tab === "leaderboards" && <Leaderboards donors={donors} projects={ranked} me={donor?.name} />}
            {tab === "how" && <HowItWorks />}
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="mx-auto mt-16 max-w-5xl px-5 text-center text-xs text-ink/40">
        Open Donor · built at Supabase Builder Day London with Supabase Database and Realtime.
        <br />
        Includes demo data. Agent activity and token spend are simulated for the demo.
      </footer>

      {/* XP pops */}
      {pops.map((p) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 1, y: 0, scale: 0.8 }}
          animate={{ opacity: 0, y: -60, scale: 1.2 }}
          transition={{ duration: 1 }}
          className="pointer-events-none fixed z-50 -translate-x-1/2 font-display text-lg font-bold text-violet"
          style={{ left: p.x, top: p.y }}
        >
          {p.text}
        </motion.div>
      ))}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: 40, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-5 py-3 font-semibold shadow-xl ${
              toast.big ? "bg-gradient-to-r from-violet to-pink text-lg text-white" : "bg-ink text-sm text-white"
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function bigConfetti() {
  const end = Date.now() + 600;
  (function frame() {
    confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.8 }, colors: COLOURS });
    confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.8 }, colors: COLOURS });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-ink/40">{label}</div>
      <Ticker value={value} className="font-mono text-2xl font-bold text-ink/70" />
    </div>
  );
}

function PlayerChip({ donor, level, progress }: { donor: Donor | null; level: number; progress: number }) {
  if (!donor) return <span className="text-sm text-ink/50">Donate to start playing ✨</span>;
  return (
    <div className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-sm ring-1 ring-ink/5">
      <Avatar name={donor.name} colour={avatarColour(donor.name)} size={28} />
      <div className="hidden text-sm font-semibold sm:block">{donor.name}</div>
      <span className="rounded-full bg-violet px-2 py-0.5 text-[11px] font-bold text-white">Lv {level}</span>
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-ink/10">
        <motion.div className="h-full bg-gradient-to-r from-violet to-pink" animate={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}

function PlayerCard({
  donor,
  onStart,
  xp,
  lvl,
  badges,
  rank,
  tokens,
}: {
  donor: Donor | null;
  onStart: () => void;
  xp: number;
  lvl: { level: number; progress: number; toNext: number };
  badges: Set<string>;
  rank: number;
  tokens: number;
}) {
  return (
    <div className="card relative overflow-hidden rounded-3xl p-5">
      <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br from-violet/25 to-pink/25 blur-2xl" />
      {!donor ? (
        <div className="relative">
          <div className="font-display text-xl font-bold">Ready, player one? 🎮</div>
          <p className="mt-1 text-sm text-ink/60">Get a donor name, then donate to earn XP and unlock badges. No sign-up needed.</p>
          <button
            onClick={onStart}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet to-pink py-3 font-display font-bold text-white shadow-lg shadow-violet/30 transition hover:scale-[1.02] active:scale-95"
          >
            Start donating
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="flex items-center gap-3">
            <Avatar name={donor.name} colour={avatarColour(donor.name)} size={48} />
            <div className="min-w-0">
              <div className="truncate font-display text-lg font-bold">{donor.name}</div>
              <div className="text-xs text-ink/50">
                {donor.city.city} · {rank ? `#${rank} on the leaderboard` : "unranked"}
              </div>
            </div>
            <div className="ml-auto flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-ink text-white">
              <span className="text-[9px] font-semibold uppercase opacity-60">Lvl</span>
              <span className="font-display text-lg font-bold leading-none">{lvl.level}</span>
            </div>
          </div>
          <div className="mt-4 flex justify-between text-xs font-semibold">
            <span>{formatTokens(xp)} XP</span>
            <span className="text-ink/40">{formatTokens(lvl.toNext)} XP to level {lvl.level + 1}</span>
          </div>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-ink/5">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-violet via-pink to-orange"
              animate={{ width: `${Math.max(3, lvl.progress * 100)}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 16 }}
            />
          </div>
          <div className="mt-1 text-xs text-ink/40">{formatTokens(tokens)} tokens donated</div>
        </div>
      )}
      <div className="relative mt-4 flex gap-2">
        {BADGES.map((b) => {
          const got = badges.has(b.id);
          return (
            <motion.div
              key={b.id}
              title={`${b.name}: ${b.desc}`}
              animate={got ? { scale: [1, 1.25, 1] } : {}}
              className={`flex h-10 flex-1 items-center justify-center rounded-xl text-lg ${got ? "bg-sun/20 ring-1 ring-sun/50" : "bg-ink/5 opacity-40 grayscale"}`}
            >
              {b.emoji}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function LiveStrip({ pledges, projects }: { pledges: Pledge[]; projects: Project[] }) {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return (
    <div className="border-y border-ink/5 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 overflow-hidden px-5 py-3">
        <span className="shrink-0 rounded-full bg-pink/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-pink">Live</span>
        <div className="flex gap-6 overflow-hidden">
          <AnimatePresence initial={false}>
            {pledges.map((p) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex shrink-0 items-center gap-2 text-sm"
              >
                <Avatar name={p.donor_name} colour={avatarColour(p.donor_name)} size={22} />
                <span className="font-semibold">{p.donor_name}</span>
                <span className="text-ink/40">→</span>
                <span className="text-ink/70">{byId.get(p.project_id)?.repo}</span>
                <span className="font-mono text-xs font-bold text-violet">+{compact(p.tokens)}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function ProjectRow({
  project,
  rank,
  tokens,
  backer,
  onDonate,
}: {
  project: Project;
  rank: number;
  tokens: number;
  backer?: string;
  onDonate: (p: Project, tokens: number, el: HTMLElement) => void;
}) {
  const level = Math.floor(tokens / PROJECT_GOAL) + 1;
  const progress = (tokens % PROJECT_GOAL) / PROJECT_GOAL;
  const medal = ["🥇", "🥈", "🥉"][rank];
  const colour = LANG_COLOURS[project.language] ?? "#8C86A0";
  return (
    <motion.div layout transition={{ type: "spring", stiffness: 260, damping: 30 }} className="card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="w-8 shrink-0 text-center font-display text-xl font-bold text-ink/30">{medal ?? rank + 1}</div>
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-white"
            style={{ background: colour }}
          >
            {project.repo.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-bold">
                <span className="font-normal text-ink/40">{project.owner}/</span>
                {project.repo}
              </span>
              {project.opt_in_only && <span className="rounded-full bg-orange/15 px-2 py-0.5 text-[10px] font-bold uppercase text-orange">opt-in only</span>}
            </div>
            <div className="truncate text-sm text-ink/50">{project.description}</div>
            <div className="mt-2 flex items-center gap-3">
              <span className="rounded-md bg-violet/10 px-1.5 py-0.5 text-[11px] font-bold text-violet">Lv {level}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-violet to-pink"
                  animate={{ width: `${Math.max(3, progress * 100)}%` }}
                  transition={{ type: "spring", stiffness: 90, damping: 16 }}
                />
              </div>
              <span className="shrink-0 font-mono text-xs text-ink/50">
                <Ticker value={tokens} /> tokens
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-ink/40">
              <span>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
                {project.language}
              </span>
              <span>★ {compact(project.stars)}</span>
              {backer && <span>👑 top backer: {backer}</span>}
            </div>
          </div>
        </div>
        <div className="flex gap-2 sm:flex-col lg:flex-row">
          {AMOUNTS.map((a, i) => (
            <button
              key={a}
              onClick={(e) => onDonate(project, a, e.currentTarget)}
              className={`flex-1 rounded-xl px-3 py-2.5 font-display text-sm font-bold transition hover:-translate-y-0.5 active:scale-95 ${
                i === 2 ? "bg-gradient-to-r from-violet to-pink text-white shadow-md shadow-violet/25" : "bg-ink/5 text-ink hover:bg-ink/10"
              }`}
            >
              +{compact(a)}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function Leaderboards({
  donors,
  projects,
  me,
}: {
  donors: { name: string; city: string; tokens: number; count: number }[];
  projects: (Project & { tokens: number })[];
  me?: string;
}) {
  const podium = [donors[1], donors[0], donors[2]];
  const heights = ["h-24", "h-32", "h-20"];
  const medals = ["🥈", "🥇", "🥉"];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="card rounded-3xl p-6">
        <div className="font-display text-xl font-bold">Top donors</div>
        <div className="mt-6 flex items-end justify-center gap-3">
          {podium.map((d, i) =>
            d ? (
              <motion.div layout key={d.name} className="flex w-28 flex-col items-center">
                <Avatar name={d.name} colour={avatarColour(d.name)} size={i === 1 ? 56 : 44} />
                <div className="mt-1 w-full truncate text-center text-sm font-bold">{d.name}</div>
                <div className="font-mono text-xs text-violet">{compact(d.tokens)}</div>
                <div className={`mt-2 flex w-full items-start justify-center rounded-t-2xl pt-2 text-2xl ${heights[i]} ${i === 1 ? "bg-gradient-to-b from-sun/40 to-sun/10" : "bg-ink/5"}`}>
                  {medals[i]}
                </div>
              </motion.div>
            ) : null,
          )}
        </div>
        <ul className="mt-4 space-y-1.5">
          {donors.slice(3, 12).map((d, i) => (
            <motion.li
              layout
              key={d.name}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 ${d.name === me ? "bg-violet/10 ring-1 ring-violet/30" : "hover:bg-ink/[0.03]"}`}
            >
              <span className="w-6 text-center font-mono text-sm text-ink/40">{i + 4}</span>
              <Avatar name={d.name} colour={avatarColour(d.name)} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">
                  {d.name} {d.name === me && <span className="text-violet">(you)</span>}
                </div>
                <div className="text-xs text-ink/40">{d.city}</div>
              </div>
              <Ticker value={d.tokens} className="font-mono text-sm font-bold" />
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="card rounded-3xl p-6">
        <div className="font-display text-xl font-bold">Most-loved projects</div>
        <ul className="mt-4 space-y-3">
          {projects.map((p, i) => (
            <motion.li layout key={p.id}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">
                  <span className="mr-2 font-mono text-ink/40">{i + 1}</span>
                  {p.owner}/{p.repo}
                </span>
                <Ticker value={p.tokens} className="font-mono text-xs font-bold text-violet" />
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-violet to-pink"
                  animate={{ width: `${(p.tokens / Math.max(1, projects[0].tokens)) * 100}%` }}
                />
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
