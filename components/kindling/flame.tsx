export function Flame({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="flame-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FF6A2B" />
          <stop offset="1" stopColor="#FFC857" />
        </linearGradient>
      </defs>
      <path
        fill="url(#flame-g)"
        d="M16 2c1 5 7 8 7 15a7 7 0 0 1-14 0c0-3 1.5-5 3-6.5 0 2.5 1 4 2.5 4.5C13 11 14 6 16 2z"
      />
    </svg>
  );
}
