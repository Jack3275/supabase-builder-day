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

export function Avatar({ name, colour, size = 36 }: { name: string; colour: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white"
      style={{ width: size, height: size, background: colour, fontSize: size * 0.42 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
