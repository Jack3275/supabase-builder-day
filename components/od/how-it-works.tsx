const STEPS = [
  ["🙋", "Maintainers opt in", "Projects install the Open Donor GitHub App or add a config file. No opt-in, no agents, no listing."],
  ["🏷️", "Labelled issues only", "Agents only touch issues a maintainer labelled agent-ok. Edit the issue afterwards and the task is dropped."],
  ["🔒", "Tokens held in escrow", "Your pledge is a ceiling. A metering proxy charges each run fairly and enforces caps."],
  ["🧪", "Clean-room agents", "Your session runs headless in the cloud, stripped of your personal information. No connectors, no files, no context: only the public repo and the issue."],
  ["👀", "Humans merge", "Agents open pull requests that disclose AI use and tokens spent. Maintainers review, merge or ban."],
  ["🏆", "Impact wins", "Leaderboards reward tokens that led to merged PRs, with anti-farming rules."],
];

const GATES = [
  ["Verified projects", true, "Only verified, opted-in maintainers. Semi-trusted: lowers risk, never assumed safe."],
  ["Sanitise", true, "Strip hidden text and links. Treat what's left as data."],
  ["Checker", false, "A tool-less model can only say ok or flag."],
  ["Clean-room sandbox", false, "Headless in the cloud. Your personal info stripped. No connectors, files or context: just the public repo and the issue."],
  ["Output gate", true, "Reject diffs touching CI, secrets or dependencies."],
] as const;

export function HowItWorks() {
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(([e, t, d], i) => (
          <div key={t} className="card rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet/10 text-xl">{e}</span>
              <span className="font-mono text-xs text-ink/40">step {i + 1}</span>
            </div>
            <div className="mt-3 font-display text-lg font-bold">{t}</div>
            <p className="mt-1 text-sm text-ink/60">{d}</p>
          </div>
        ))}
      </div>
      <div className="card mt-6 rounded-2xl p-6">
        <div className="font-display text-xl font-bold">Five gates against prompt injection 🛡️</div>
        <p className="mt-1 text-sm text-ink/60">Issue text is treated as hostile. Code, not an AI, decides what reaches an agent and what leaves the sandbox.</p>
        <div className="mt-5 flex flex-col gap-2 md:flex-row md:items-stretch">
          {GATES.map(([t, det, d], i) => (
            <div key={t} className="flex flex-1 items-center gap-2">
              <div className="h-full flex-1 rounded-xl border border-ink/5 bg-[#FAFAF8] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-ink/40">gate {i + 1}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${det ? "bg-lime/15 text-lime" : "bg-violet/10 text-violet"}`}>{det ? "no AI" : "contained AI"}</span>
                </div>
                <div className="mt-1 font-display font-bold">{t}</div>
                <p className="text-xs text-ink/60">{d}</p>
              </div>
              {i < GATES.length - 1 && <span className="hidden text-ink/30 md:block">→</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
