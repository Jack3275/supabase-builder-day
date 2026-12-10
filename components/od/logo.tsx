"use client";

import { useState } from "react";
import { fallbackAvatar } from "@/lib/open-donor";

export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="od-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6C4CF1" />
          <stop offset="1" stopColor="#E64BA6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#od-g)" />
      <path fill="#fff" d="M16 24s-7-4.3-7-9.2A3.9 3.9 0 0 1 16 12.6a3.9 3.9 0 0 1 7 2.2C23 19.7 16 24 16 24z" />
    </svg>
  );
}

/** GitHub profile picture when we have one, otherwise a coloured initial. */
export function Avatar({ name, colour, src, size = 36, ring }: { name: string; colour: string; src?: string | null; size?: number; ring?: string }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined };
  const url = src && !broken ? src : fallbackAvatar(name);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} onError={() => setBroken(true)} className="shrink-0 rounded-full bg-white object-cover" style={style} />;
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white"
      style={{ ...style, background: colour, fontSize: size * 0.42 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
