import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OpenDonorApp, type Base } from "@/components/od/app";
import { Logo } from "@/components/od/logo";
import type { Pledge, Project } from "@/lib/open-donor";

async function Live() {
  const supabase = await createClient();
  const [{ data: projects }, { data: pledges }, { data: pt }, { data: dt }, { data: ct }, { data: st }] = await Promise.all([
    supabase.from("projects").select("*").order("id"),
    supabase.from("pledges").select("*").order("id", { ascending: false }).limit(300),
    supabase.from("project_totals").select("*"),
    supabase.from("donor_totals").select("*"),
    supabase.from("country_totals").select("*"),
    supabase.from("stats").select("*").single(),
  ]);
  const base: Base = {
    total: Number(st?.total_tokens ?? 0),
    donorCount: Number(st?.donors ?? 0),
    projects: Object.fromEntries((pt ?? []).map((r) => [r.project_id, Number(r.tokens)])),
    donors: (dt ?? []).map((r) => ({ name: r.donor_name, city: r.donor_city, tokens: Number(r.tokens), count: r.pledges, avatar: r.donor_avatar })),
    countries: Object.fromEntries((ct ?? []).map((r) => [r.country, Number(r.tokens)])),
  };
  return <OpenDonorApp initialProjects={(projects ?? []) as Project[]} initialPledges={(pledges ?? []) as Pledge[]} base={base} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Logo className="h-12 w-12 animate-pulse" />
        </div>
      }
    >
      <Live />
    </Suspense>
  );
}
