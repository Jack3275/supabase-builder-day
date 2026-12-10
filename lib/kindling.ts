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

const ADJ = ["blazing", "glowing", "spicy", "cosy", "molten", "sparky", "toasty", "smouldering"];
const NOUN = ["ember", "torch", "match", "lantern", "bonfire", "candle", "phoenix", "comet"];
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
