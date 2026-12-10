const STEPS = [
  ["Opt-in only", "Maintainers install the Kindling GitHub App or commit a .kindling.yml. No opt-in, no agents."],
  ["Labelled issues only", "Agents only touch issues a maintainer labelled agent-ok. Edit the issue afterwards and the task is dropped."],
  ["Escrow", "A pledge is a ceiling held in escrow. A metering proxy charges each run pro rata and enforces caps."],
  ["Headless donation", "You fund an API budget, never hand over a login. Agents run in a throwaway sandbox with no secrets."],
  ["Agents never merge", "They open pull requests that disclose AI use and tokens spent. Humans review, merge or ban."],
  ["Impact, not hype", "Leaderboards rank tokens that led to merged PRs, with anti-farming rules."],
];

const GATES = [
  ["Intake", "no AI", "Label, actor and allowlist checks, size limits."],
  ["Sanitise", "no AI", "Strip hidden text, zero-width characters and links. Wrap what's left as quoted data."],
  ["Checker", "tool-less AI", "A small model can only answer ok or flag. Anything else is a flag."],
  ["Sandbox", "worker", "No secrets, no private data, network allowlist, hard token cap."],
  ["Output gate", "no AI", "Reject diffs touching CI, secrets, new network calls or dependencies."],
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
      <div className="mb-8">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-ember">How it works</div>
        <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Safe by design, not by vibes</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(([t, d], i) => (
          <div key={t} className="glass rounded-2xl p-5">
            <div className="font-mono text-sm text-gold">0{i + 1}</div>
            <div className="mt-1 font-display text-lg font-bold">{t}</div>
            <p className="mt-1 text-sm text-mute">{d}</p>
          </div>
        ))}
      </div>
      <h3 className="mt-14 font-display text-2xl font-bold">
        Five gates against prompt injection
      </h3>
      <p className="mt-1 text-sm text-mute">Issue text is hostile data. Code, not an AI, decides what reaches the agent and what leaves the sandbox.</p>
      <div className="mt-6 grid gap-3 md:grid-cols-5">
        {GATES.map(([t, tag, d], i) => (
          <div key={t} className="relative rounded-2xl border border-white/5 bg-plum/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-ember">gate {i + 1}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] ${tag === "no AI" ? "bg-mint/15 text-mint" : "bg-spark/15 text-spark"}`}>{tag}</span>
            </div>
            <div className="mt-2 font-display font-bold">{t}</div>
            <p className="mt-1 text-xs text-mute">{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
