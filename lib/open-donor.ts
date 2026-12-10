export type Project = {
  id: number;
  owner: string;
  repo: string;
  description: string;
  language: string;
  lat: number;
  lng: number;
  stars: number;
  opt_in_only: boolean;
};

export type Pledge = {
  id: number;
  donor_name: string;
  donor_city: string;
  donor_avatar: string | null;
  donor_lat: number;
  donor_lng: number;
  project_id: number;
  tokens: number;
  is_demo: boolean;
  created_at: string;
};

export const LANG_COLOURS: Record<string, string> = {
  Python: "#3572A5",
  TypeScript: "#3178C6",
  Rust: "#DEA584",
  "C++": "#F34B7D",
};

export const DEMO_CITIES = [
  { city: "London", lat: 51.51, lng: -0.13 },
  { city: "Manchester", lat: 53.48, lng: -2.24 },
  { city: "Edinburgh", lat: 55.95, lng: -3.19 },
  { city: "Bristol", lat: 51.45, lng: -2.59 },
  { city: "Brighton", lat: 50.82, lng: -0.14 },
  { city: "Leeds", lat: 53.8, lng: -1.55 },
];

const ADJ = ["brave", "swift", "clever", "cosmic", "lucky", "mighty", "nimble", "sunny"];
const NOUN = ["otter", "falcon", "panda", "comet", "fox", "badger", "koala", "lynx"];
export function randomDonorName() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  return `${a}_${n}${Math.floor(Math.random() * 90 + 10)}`;
}

export function formatTokens(n: number) {
  return Math.round(n).toLocaleString("en-GB");
}

export function compact(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return `${n}`;
}

// Gamification
export const XP_PER_TOKEN = 1 / 100; // 100 tokens = 1 XP
export function levelFor(xp: number) {
  // Level n needs 50 * n^2 XP
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const cur = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, progress: (xp - cur) / (next - cur), toNext: Math.ceil(next - xp) };
}

export const PROJECT_GOAL = 250_000;

export type Badge = { id: string; emoji: string; name: string; desc: string };
export const BADGES: Badge[] = [
  { id: "first", emoji: "🌱", name: "First Seed", desc: "Make your first donation" },
  { id: "10k", emoji: "💎", name: "10k Club", desc: "Donate 10,000 tokens" },
  { id: "spread", emoji: "🌈", name: "Spread the Love", desc: "Back 3 different projects" },
  { id: "combo", emoji: "⚡", name: "Combo x5", desc: "Make 5 donations" },
  { id: "whale", emoji: "🐋", name: "Whale", desc: "Donate 100,000 tokens" },
];

export function earnedBadges(mine: { tokens: number; project_id: number }[]) {
  const total = mine.reduce((s, p) => s + p.tokens, 0);
  const projects = new Set(mine.map((p) => p.project_id)).size;
  const ids = new Set<string>();
  if (mine.length >= 1) ids.add("first");
  if (total >= 10_000) ids.add("10k");
  if (projects >= 3) ids.add("spread");
  if (mine.length >= 5) ids.add("combo");
  if (total >= 100_000) ids.add("whale");
  return ids;
}

const AVATAR_COLOURS = ["#6C4CF1", "#E64BA6", "#FF8A3D", "#22C55E", "#0EA5E9", "#FFB020", "#14B8A6", "#F43F5E"];
export function avatarColour(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[h % AVATAR_COLOURS.length];
}

export const githubAvatar = (user: string) => `https://github.com/${user}.png?size=120`;

export type Tier = { name: string; min: number; colour: string; bg: string; icon: string };
export const TIERS: Tier[] = [
  { name: "Bronze", min: 0, colour: "#C7744A", bg: "#F6E3D8", icon: "★" },
  { name: "Silver", min: 10_000, colour: "#8A94A6", bg: "#E9ECF1", icon: "⚔" },
  { name: "Gold", min: 50_000, colour: "#E0A800", bg: "#FFF1C2", icon: "✦" },
  { name: "Platinum", min: 150_000, colour: "#5B8DEF", bg: "#E1EBFD", icon: "◆" },
  { name: "Diamond", min: 400_000, colour: "#14B8A6", bg: "#D5F5F0", icon: "❖" },
  { name: "Ruby", min: 1_000_000, colour: "#E5484D", bg: "#FDE2E3", icon: "✹" },
];
export function tierFor(tokens: number) {
  return [...TIERS].reverse().find((t) => tokens >= t.min) ?? TIERS[0];
}
