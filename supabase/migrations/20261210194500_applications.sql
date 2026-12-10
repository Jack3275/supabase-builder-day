create table public.project_applications (
  id bigint generated always as identity primary key,
  repo_url text not null check (repo_url ~* '^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/?$'),
  maintainer text not null check (char_length(maintainer) between 1 and 40),
  theme text not null,
  monthly_cap integer not null check (monthly_cap between 1000000 and 1000000000),
  agent_label text not null default 'agent-ok',
  status text not null default 'pending verification',
  created_at timestamptz not null default now()
);
alter table public.project_applications enable row level security;
-- Maintainers can apply; nobody can read or change applications from the browser.
create policy "anyone can apply" on public.project_applications for insert to anon, authenticated
  with check (status = 'pending verification');
