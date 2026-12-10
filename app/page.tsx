import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { KindlingApp } from "@/components/kindling/app";
import { Flame } from "@/components/kindling/flame";
import type { Pledge, Project } from "@/lib/kindling";

async function Live() {
  const supabase = await createClient();
  const [{ data: projects }, { data: pledges }] = await Promise.all([
    supabase.from("projects").select("*").order("id"),
    supabase.from("pledges").select("*").order("created_at", { ascending: false }).limit(1000),
  ]);
  return <KindlingApp initialProjects={(projects ?? []) as Project[]} initialPledges={(pledges ?? []) as Pledge[]} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Flame className="h-12 w-12 animate-pulse" />
        </div>
      }
    >
      <Live />
    </Suspense>
  );
}
