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
  THEMES,
  THEME_EMOJI,
  avatarColour,
  compact,
  earnedBadges,
  formatTokens,
  githubAvatar,
  levelFor,
  randomDonorName,
  type Pledge,
  type Project,
} from "@/lib/open-donor";
import { Ticker } from "./ticker";
import { Avatar, Logo } from "./logo";
import { AgentFeed } from "./agent-feed";
import { DonateSheet } from "./donate-sheet";
import { Safety } from "./safety";
import { Register } from "./register";
import { MyProjects } from "./my-projects";
import { HowItWorks } from "./how-it-works";
import { Leaderboards } from "./leaderboards";

type Tab = "projects" | "leaderboards" | "register" | "mine" | "how";
type Donor = { name: string; city: { city: string; country?: string; lat: number; lng: number }; avatar?: string | null };
type Pop = { id: number; x: number; y: number; text: string };

const COLOURS = ["#6C4CF1", "#E64BA6", "#FF8A3D", "#FFB020", "#22C55E"];

export type Base = {
  total: number;
  donorCount: number;
  projects: Record<number, number>;
  donors: { name: string; city: string; tokens: number; count: number; avatar: string | null }[];
  countries: Record<string, number>;
};

export function OpenDonorApp({ initialProjects, initialPledges, base }: { initialProjects: Project[]; initialPledges: Pledge[]; base: Base }) {
  const supabase = useMemo(() => createClient(), []);
  const [projects] = useState(initialProjects);
  const [pledges, setPledges] = useState(initialPledges);
  const [donor, setDonor] = useState<Donor | null>(null);
  const [tab, setTab] = useState<Tab>("projects");
  const [role, setRole] = useState<"donor" | "maintainer">("donor");
  function switchRole(r: "donor" | "maintainer") {
    setRole(r);
    setTab(r === "maintainer" ? "mine" : "projects");
    if (r === "maintainer") setTimeout(() => document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  const [toast, setToast] = useState<{ id: number; text: string; big?: boolean } | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);
  const popId = useRef(0);
  const [sheet, setSheet] = useState<Project | null>(null);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("open-donor");
    if (saved) setDonor(JSON.parse(saved));
  }, []);

  // Load this donor's own history so XP and badges survive a reload.
  useEffect(() => {
    if (!donor) return;
    supabase
      .from("pledges")
      .select("*")
      .eq("donor_name", donor.name)
      .then(({ data }) => {
        if (!data) return;
        setPledges((prev) => {
          const have = new Set(prev.map((p) => p.id));
          return [...prev, ...(data as Pledge[]).filter((p) => !have.has(p.id))];
        });
      });
  }, [donor, supabase]);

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

  // Server totals cover every pledge; "fresh" pledges arrived after the page loaded.
  const initialIds = useMemo(() => new Set(initialPledges.map((p) => p.id)), [initialPledges]);
  const maxInitialId = useMemo(() => Math.max(0, ...initialPledges.map((p) => p.id)), [initialPledges]);
  const fresh = useMemo(() => pledges.filter((p) => !initialIds.has(p.id) && p.id > maxInitialId), [pledges, initialIds, maxInitialId]);
  const total = base.total + fresh.reduce((s, p) => s + p.tokens, 0);
  const byProject = useMemo(() => {
    const m = new Map<number, number>(Object.entries(base.projects).map(([k, v]) => [Number(k), v]));
    for (const p of fresh) m.set(p.project_id, (m.get(p.project_id) ?? 0) + p.tokens);
    return m;
  }, [fresh, base]);
  const countryTotals = useMemo(() => {
    const m = new Map<string, number>(Object.entries(base.countries));
    for (const p of fresh) {
      const c = p.donor_country ?? "United Kingdom";
      m.set(c, (m.get(c) ?? 0) + p.tokens);
    }
    return m;
  }, [fresh, base]);

  const ranked = useMemo(
    () => [...projects].map((p) => ({ ...p, tokens: byProject.get(p.id) ?? 0 })).sort((a, b) => b.tokens - a.tokens),
    [projects, byProject],
  );

  const donors = useMemo(() => {
    const m = new Map<string, { name: string; city: string; tokens: number; count: number; avatar: string | null }>(
      base.donors.map((d) => [d.name, { ...d }]),
    );
    for (const p of fresh) {
      const d = m.get(p.donor_name) ?? { name: p.donor_name, city: p.donor_city, tokens: 0, count: 0, avatar: p.donor_avatar ?? null };
      d.tokens += p.tokens;
      d.count += 1;
      m.set(p.donor_name, d);
    }
    return [...m.values()].sort((a, b) => b.tokens - a.tokens);
  }, [fresh, base]);
  const donorCount = base.donorCount + new Set(fresh.map((p) => p.donor_name).filter((n) => !base.donors.some((d) => d.name === n))).size;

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

  function ensureDonor(github?: string) {
    if (donor && !github) return donor;
    const gh = github?.trim().replace(/^@/, "");
    const d: Donor = {
      name: gh || randomDonorName(),
      avatar: gh ? githubAvatar(gh) : null,
      city: DEMO_CITIES[Math.floor(Math.random() * DEMO_CITIES.length)],
    };
    localStorage.setItem("open-donor", JSON.stringify(d));
    setDonor(d);
    return d;
  }

  async function donate(project: Project, tokens: number, agent: string, el: HTMLElement) {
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
        donor_avatar: d.avatar ?? null,
        donor_city: d.city.city,
        donor_country: d.city.country ?? "United Kingdom",
        user_id: (await supabase.auth.getUser()).data.user?.id ?? null,
        agent,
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
            <span className="whitespace-nowrap font-display text-lg font-bold tracking-tight">Open Donor</span>
            <span className="ml-2 hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink/50 shadow-sm ring-1 ring-ink/5 sm:flex">
              Built with
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://cdn.simpleicons.org/supabase" alt="" className="h-4 w-4" />
              <span className="text-ink">Supabase</span>
              <span className="text-ink/30">+</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://www.google.com/s2/favicons?domain=devin.ai&sz=64" alt="" className="h-4 w-4 rounded" />
              <span className="text-ink">Devin</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-full bg-ink/5 p-1 md:flex">
              {(["donor", "maintainer"] as const).map((r) => (
                <button key={r} onClick={() => switchRole(r)} className="relative whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold">
                  {role === r && <motion.span layoutId="role" className="absolute inset-0 rounded-full bg-white shadow-sm" />}
                  <span className={`relative ${role === r ? "text-ink" : "text-ink/50"}`}>{r === "donor" ? "Donor" : "Maintainer"}</span>
                </button>
              ))}
            </div>
            <a
              href="https://github.com/Jack3275/supabase-builder-day"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold shadow-sm ring-1 ring-ink/5 sm:flex"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://cdn.simpleicons.org/github" alt="" className="h-4 w-4" /> GitHub
            </a>
            <PlayerChip donor={donor} level={lvl.level} progress={lvl.progress} />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="dots">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-[1.25fr_1fr] md:items-center md:py-16">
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
            <p className="mt-4 max-w-lg text-lg text-ink/60">Give an agent session. Level up. Fix open source.</p>
            <div className="mt-8 grid max-w-xl grid-cols-[1.6fr_1fr_1fr] gap-2">
              <Stat label="Tokens donated" value={total} big />
              <Stat label="Donors" value={donorCount} />
              <Stat label="Projects" value={projects.length} />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <PlayerCard
              donor={donor}
              onStart={(gh) => {
                ensureDonor(gh);
                bigConfetti();
              }}
              xp={xp}
              lvl={lvl}
              badges={badges}
              rank={myRank}
              tokens={myTokens}
            />
          </div>
        </div>
      </section>

      <LiveStrip pledges={pledges.slice(0, 12)} projects={projects} />

      {/* Tabs */}
      <div id="explore" className="mx-auto max-w-5xl scroll-mt-16 px-5 pt-12">
        <div className="text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-violet">Explore</div>
          <h2 className="mt-2 font-display text-4xl font-bold">{role === "donor" ? "Find a project. Climb the league." : "Put donated agents to work."}</h2>
        </div>
        <div className="mt-6 flex justify-center">
          <div className="inline-flex rounded-2xl bg-white p-1 shadow-sm ring-1 ring-ink/5">
            {(
              (role === "donor"
                ? [
                    ["projects", "🚀 Projects"],
                    ["leaderboards", "🏆 Leaderboards"],
                    ["how", "💡 How it works"],
                  ]
                : [
                    ["mine", "📂 My projects"],
                    ["register", "📝 Register a project"],
                    ["how", "💡 How it works"],
                  ]) as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className="relative rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:px-5 sm:text-sm"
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
              <div>
                <div className="card flex items-center gap-2 rounded-2xl px-4">
                  <span className="text-ink/40">🔍</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search projects, languages or topics"
                    className="w-full bg-transparent py-3.5 outline-none"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[null, ...THEMES].map((t) => (
                    <button
                      key={t ?? "all"}
                      onClick={() => setTheme(t)}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${theme === t ? "bg-ink text-white" : "bg-white text-ink/60 ring-1 ring-ink/10 hover:text-ink"}`}
                    >
                      {t ? `${THEME_EMOJI[t]} ${t}` : "✨ All"}
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex flex-col gap-3">
                  {ranked
                    .filter((p) => !theme || p.theme === theme)
                    .filter((p) => {
                      const q = query.trim().toLowerCase();
                      return !q || `${p.owner} ${p.repo} ${p.description} ${p.language} ${p.theme}`.toLowerCase().includes(q);
                    })
                    .filter((_, i) => showAll || theme || query.trim() || i < 10)
                    .map((p) => (
                      <ProjectRow key={p.id} project={p} rank={ranked.indexOf(p)} tokens={p.tokens} backer={topBacker.get(p.id)} onOpen={setSheet} />
                    ))}
                </div>
                {!showAll && !theme && !query.trim() && ranked.length > 10 && (
                  <div className="mt-5 flex justify-center">
                    <button
                      onClick={() => setShowAll(true)}
                      className="rounded-2xl bg-white px-6 py-3 font-display font-bold shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5"
                    >
                      Show all {ranked.length} projects ↓
                    </button>
                  </div>
                )}
              </div>
            )}
            {tab === "leaderboards" && (
              <Leaderboards pledges={pledges} countryTotals={countryTotals} donors={donors} projects={ranked} me={donor?.name} myTokens={myTokens} myLevel={lvl} badgeCount={badges.size} badgeTotal={BADGES.length} />
            )}
            {tab === "register" && <Register />}
            {tab === "mine" && <MyProjects />}
            {tab === "how" && (
              <div>
                <div className="mb-4 max-w-md">
                  <AgentFeed projects={projects} />
                </div>
                <HowItWorks />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <Safety
        onLearnMore={() => {
          setTab("how");
          document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <LogoStrip />

      <footer className="mx-auto mt-16 max-w-5xl px-5 text-center text-xs text-ink/40">
        Open Donor · built at Supabase Builder Day London with Supabase Database and Realtime.
        <br />
        Includes demo data. Agent activity and token spend are simulated for the demo.
      </footer>

      <DonateSheet project={sheet} onClose={() => setSheet(null)} onDonate={donate} />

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

function Stat({ label, value, big }: { label: string; value: number; big?: boolean }) {
  return (
    <div className="card flex flex-col justify-between rounded-2xl px-4 py-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink/40">{label}</div>
      {big ? (
        <span className="font-mono text-2xl font-bold sm:text-3xl">{compact(value)}</span>
      ) : (
        <Ticker value={value} className="font-mono text-2xl font-bold text-ink/80 sm:text-3xl" />
      )}
    </div>
  );
}

function PlayerChip({ donor, level, progress }: { donor: Donor | null; level: number; progress: number }) {
  if (!donor) return <span className="text-sm text-ink/50">Donate to start playing ✨</span>;
  return (
    <div className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-sm ring-1 ring-ink/5">
      <Avatar name={donor.name} colour={avatarColour(donor.name)} src={donor.avatar} size={28} />
      <div className="hidden text-sm font-semibold xl:block">{donor.name}</div>
      <span className="whitespace-nowrap rounded-full bg-violet px-2 py-0.5 text-[11px] font-bold text-white">Lv {level}</span>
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
  onStart: (github: string) => void;
  xp: number;
  lvl: { level: number; progress: number; toNext: number };
  badges: Set<string>;
  rank: number;
  tokens: number;
}) {
  const [gh, setGh] = useState("");
  return (
    <div className="card relative overflow-hidden rounded-3xl p-5">
      <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br from-violet/25 to-pink/25 blur-2xl" />
      {!donor ? (
        <div className="relative">
          <div className="font-display text-xl font-bold">Ready, player one? 🎮</div>
          <p className="mt-1 text-sm text-ink/60">Enter your GitHub username to show your profile picture, or leave it blank to play as a guest. No sign-up needed.</p>
          <div className="mt-4 flex items-center rounded-2xl bg-ink/5 px-3 ring-violet/40 focus-within:ring-2">
            <span className="text-ink/40">github.com/</span>
            <input
              value={gh}
              onChange={(e) => setGh(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onStart(gh)}
              placeholder="username"
              className="w-full bg-transparent py-3 text-base font-semibold outline-none"
              autoCapitalize="off"
              autoCorrect="off"
            />
          </div>
          <button
            onClick={() => onStart(gh)}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet to-pink py-3 font-display font-bold text-white shadow-lg shadow-violet/30 transition hover:scale-[1.02] active:scale-95"
          >
            Start donating
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="flex items-center gap-3">
            <Avatar name={donor.name} colour={avatarColour(donor.name)} src={donor.avatar} size={48} />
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
                <Avatar name={p.donor_name} colour={avatarColour(p.donor_name)} src={p.donor_avatar} size={22} />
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
  onOpen,
}: {
  project: Project;
  rank: number;
  tokens: number;
  backer?: string;
  onOpen: (p: Project) => void;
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={githubAvatar(project.owner)} alt={project.owner} className="h-12 w-12 shrink-0 rounded-2xl bg-white object-cover ring-1 ring-ink/5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://github.com/${project.owner}/${project.repo}`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-1.5 font-display text-lg font-bold"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="https://cdn.simpleicons.org/github" alt="GitHub" className="h-4 w-4 opacity-70" />
                <span className="group-hover:underline">
                  <span className="font-normal text-ink/40">{project.owner}/</span>
                  {project.repo}
                </span>
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-semibold text-ink/50 group-hover:bg-ink group-hover:text-white">GitHub ↗</span>
              </a>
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
              <span>
                {THEME_EMOJI[project.theme]} {project.theme}
              </span>
              {backer && <span>👑 top backer: {backer}</span>}
            </div>
          </div>
        </div>
        <button
          onClick={() => onOpen(project)}
          className="rounded-2xl bg-gradient-to-r from-violet to-pink px-8 py-3.5 font-display text-base font-extrabold tracking-wide text-white shadow-lg shadow-violet/25 [text-shadow:0_1px_2px_rgba(22,20,42,0.35)] transition hover:-translate-y-0.5 active:scale-95"
        >
          Donate
        </button>
      </div>
    </motion.div>
  );
}

const LOGOS = [
  ["Claude", "https://cdn.simpleicons.org/claude"],
  ["OpenAI", "https://www.google.com/s2/favicons?domain=openai.com&sz=64"],
  ["Gemini", "https://cdn.simpleicons.org/googlegemini"],
  ["Cursor", "https://cdn.simpleicons.org/cursor"],
  ["GitHub", "https://cdn.simpleicons.org/github"],
  ["Vercel", "https://cdn.simpleicons.org/vercel"],
  ["Linux", "https://cdn.simpleicons.org/linux"],
];

function LogoStrip() {
  return (
    <section className="mx-auto mt-10 max-w-5xl border-t border-ink/5 px-5 pt-10">
      <div className="text-center text-xs font-semibold uppercase tracking-wider text-ink/40">Donate sessions from the agents you already use</div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
        {LOGOS.map(([name, src]) => (
          <div key={name} className="flex items-center gap-2 opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-6 w-6 rounded" />
            <span className="font-display text-lg font-bold text-ink/80">{name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
