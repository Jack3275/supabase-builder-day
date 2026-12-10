"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Avatar } from "./logo";
import { Ticker } from "./ticker";
import { FLAGS, TIERS, avatarColour, compact, githubAvatar, tierFor, type Pledge, type Project, type Tier } from "@/lib/open-donor";

export type DonorRow = { name: string; city: string; tokens: number; count: number; avatar: string | null };

function TierGem({ tier, locked, size = 56 }: { tier: Tier; locked?: boolean; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="flex items-center justify-center font-bold text-white"
        style={{
          width: size,
          height: size,
          clipPath: "polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)",
          background: locked ? "#E7E4F7" : `linear-gradient(160deg, ${tier.bg}, ${tier.colour})`,
          color: locked ? "#B9B2E6" : "#fff",
          fontSize: size * 0.38,
          filter: locked ? undefined : `drop-shadow(0 4px 8px ${tier.colour}55)`,
        }}
      >
        {locked ? "🔒" : tier.icon}
      </div>
      <span className={`text-[11px] font-semibold ${locked ? "text-ink/30" : "text-ink/70"}`}>{tier.name}</span>
    </div>
  );
}

function TierPill({ tokens }: { tokens: number }) {
  const t = tierFor(tokens);
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: t.bg, color: t.colour }}>
      <span>{t.icon}</span>
      {t.name}
    </span>
  );
}

function Coin() {
  return <span className="inline-block h-4 w-4 rounded-full border-2 border-orange bg-sun align-[-2px]" />;
}

export function Leaderboards({
  pledges,
  donors,
  projects,
  me,
  myTokens,
  myLevel,
  badgeCount,
  badgeTotal,
}: {
  pledges: Pledge[];
  donors: DonorRow[];
  projects: (Project & { tokens: number })[];
  me?: string;
  myTokens: number;
  myLevel: { level: number; progress: number };
  badgeCount: number;
  badgeTotal: number;
}) {
  const [view, setView] = useState<"donors" | "countries" | "projects">("donors");
  const [projectFilter, setProjectFilter] = useState<number | "all">("all");
  const myTier = tierFor(myTokens);
  const nextTier = TIERS[TIERS.indexOf(myTier) + 1];
  type R = { key: string; name: string; sub: string; tokens: number; avatar: string | null; flag?: string };
  let rows: R[];
  if (view === "projects") {
    rows = projects.map((p) => ({ key: String(p.id), name: `${p.owner}/${p.repo}`, sub: p.language, tokens: p.tokens, avatar: githubAvatar(p.owner) }));
  } else if (view === "countries") {
    const m = new Map<string, number>();
    for (const p of pledges) {
      const c = p.donor_country ?? "United Kingdom";
      m.set(c, (m.get(c) ?? 0) + p.tokens);
    }
    rows = [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([c, t]) => ({ key: c, name: c, sub: "", tokens: t, avatar: null, flag: FLAGS[c] ?? "🏳️" }));
  } else if (projectFilter === "all") {
    rows = donors.map((d) => ({ key: d.name, name: d.name, sub: d.city, tokens: d.tokens, avatar: d.avatar }));
  } else {
    const m = new Map<string, R>();
    for (const p of pledges.filter((x) => x.project_id === projectFilter)) {
      const r = m.get(p.donor_name) ?? { key: p.donor_name, name: p.donor_name, sub: p.donor_city, tokens: 0, avatar: p.donor_avatar };
      r.tokens += p.tokens;
      m.set(p.donor_name, r);
    }
    rows = [...m.values()].sort((a, b) => b.tokens - a.tokens);
  }
  const myIndex = view === "donors" && projectFilter === "all" && me ? donors.findIndex((d) => d.name === me) : -1;
  const podium = [rows[1], rows[0], rows[2]];

  return (
    <div className="mx-auto max-w-2xl">
      {/* Tier row */}
      <div className="card rounded-3xl p-6">
        <div className="flex justify-between gap-2 overflow-x-auto pb-1">
          {TIERS.map((t) => (
            <TierGem key={t.name} tier={t} locked={myTokens < t.min} />
          ))}
        </div>
        <div className="mt-5 font-display text-3xl font-bold">{me ? `${myTier.name} League` : "Leagues"}</div>
        <p className="text-sm text-ink/50">
          {me
            ? nextTier
              ? `${compact(nextTier.min - myTokens)} more tokens to reach ${nextTier.name}.`
              : "Top tier. Legend."
            : "Donate to join a league. Every token moves you up."}
        </p>

        {/* Segmented toggle */}
        <div className="mt-5 grid grid-cols-3 rounded-2xl bg-ink/5 p-1">
          {(["donors", "countries", "projects"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className="relative rounded-xl py-2.5 text-sm font-semibold">
              {view === v && <motion.span layoutId="lb-toggle" className="absolute inset-0 rounded-xl bg-ink" />}
              <span className={`relative ${view === v ? "text-white" : "text-ink/50"}`}>{v === "donors" ? "🌐 Global" : v === "countries" ? "🗺️ Countries" : "🚀 Projects"}</span>
            </button>
          ))}
        </div>
        {view === "donors" && (
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="mt-3 w-full rounded-xl bg-ink/5 px-3 py-2.5 text-sm font-semibold outline-none"
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                Donors to {p.owner}/{p.repo}
              </option>
            ))}
          </select>
        )}

        {/* My progress */}
        {me && (
          <>
            <div className="mt-6 text-xs font-semibold uppercase tracking-wider text-ink/40">My progress</div>
            <div className="mt-2 grid grid-cols-3 gap-4 rounded-2xl border border-ink/5 p-4">
              <Progress colour="#FF8A3D" value={myLevel.progress} label={`Lvl ${myLevel.level}`} icon="⭐" />
              <Progress colour="#6C4CF1" value={badgeCount / badgeTotal} label={`${badgeCount}/${badgeTotal} badges`} icon="🏅" />
              <Progress
                colour="#22C55E"
                value={nextTier ? (myTokens - myTier.min) / (nextTier.min - myTier.min) : 1}
                label={nextTier ? `${compact(myTokens)}/${compact(nextTier.min)}` : compact(myTokens)}
                icon="🔥"
              />
            </div>
          </>
        )}
      </div>

      {/* Podium */}
      <div className="card mt-4 rounded-3xl px-6 pt-8">
        <div className="flex items-end justify-center gap-3">
          {podium.map((r, i) => {
            if (!r) return <div key={i} className="w-28" />;
            const place = [2, 1, 3][i];
            const first = place === 1;
            return (
              <motion.div layout key={r.key} className="flex w-28 flex-col items-center sm:w-32">
                {r.flag ? (
                  <span className="flex items-center justify-center rounded-full bg-white shadow" style={{ width: first ? 72 : 60, height: first ? 72 : 60, fontSize: first ? 40 : 32, boxShadow: `0 0 0 3px ${first ? "#6C4CF1" : "#FF8A3D"}` }}>{r.flag}</span>
                ) : (
                  <Avatar name={r.name} colour={avatarColour(r.name)} src={r.avatar} size={first ? 72 : 60} ring={first ? "#6C4CF1" : "#FF8A3D"} />
                )}
                <div className="mt-2 w-full truncate text-center text-sm font-bold">{r.name}</div>
                <div
                  className={`relative mt-3 flex w-full flex-col items-center rounded-t-2xl pt-5 ${first ? "h-44 bg-gradient-to-b from-[#8B6CF6] to-violet" : "h-32 bg-gradient-to-b from-[#F4A27A] to-[#E07B52]"}`}
                >
                  <span className="absolute -top-4 flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-mono text-xs font-bold shadow">
                    <Coin /> {compact(r.tokens)}
                  </span>
                  <span className="font-display text-6xl font-bold text-white/95">{place}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Ranked list */}
      <ul className="card mt-4 divide-y divide-ink/5 overflow-hidden rounded-3xl">
        {rows.slice(3, 20).map((r, i) => {
          const isMe = view === "donors" && r.name === me;
          void i;
          return (
            <motion.li layout key={r.key} className={`flex items-center gap-4 px-5 py-3.5 ${isMe ? "bg-violet/10" : ""}`}>
              <span className="w-7 text-center font-mono text-sm text-ink/40">{String(i + 4).padStart(2, "0")}</span>
              {r.flag ? <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/5 text-2xl">{r.flag}</span> : <Avatar name={r.name} colour={avatarColour(r.name)} src={r.avatar} size={44} />}
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">
                  {r.name} {isMe && <span className="text-violet">(you)</span>}
                </div>
                <TierPill tokens={r.tokens} />
              </div>
              <span className="flex items-center gap-1.5 font-mono text-sm font-bold">
                <Ticker value={r.tokens} /> <Coin />
              </span>
            </motion.li>
          );
        })}
      </ul>

      {myIndex >= 0 && (
        <div className="pointer-events-none sticky bottom-6 mt-4 flex justify-center">
          <div className="flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-xl ring-1 ring-ink/5">
            <Avatar name={me!} colour={avatarColour(me!)} src={donors[myIndex].avatar} size={32} />
            <div className="leading-tight">
              <div className="text-sm font-bold">You</div>
              <div className="text-[11px] text-ink/50">#{myIndex + 1}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Progress({ colour, value, label, icon }: { colour: string; value: number; label: string; icon: string }) {
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink/5">
        <motion.div className="h-full rounded-full" style={{ background: colour }} animate={{ width: `${Math.max(4, Math.min(1, value) * 100)}%` }} />
      </div>
      <div className="mt-1.5 text-xs font-semibold text-ink/60">
        {icon} {label}
      </div>
    </div>
  );
}
