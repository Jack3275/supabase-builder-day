import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OpenDonorApp } from "@/components/od/app";
import { Logo } from "@/components/od/logo";
import type { Pledge, Project } from "@/lib/open-donor";

async function Live() {
  const supabase = await createClient();
  const [{ data: projects }, { data: pledges }] = await Promise.all([
    supabase.from("projects").select("*").order("id"),
    supabase.from("pledges").select("*").order("created_at", { ascending: false }).limit(1000),
  ]);
  return <OpenDonorApp initialProjects={(projects ?? []) as Project[]} initialPledges={(pledges ?? []) as Pledge[]} />;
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
