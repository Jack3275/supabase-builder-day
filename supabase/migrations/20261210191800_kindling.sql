create table public.projects (
  id serial primary key,
  owner text not null,
  repo text not null,
  description text not null,
  language text not null,
  lat double precision not null,
  lng double precision not null,
  stars integer not null default 0,
  opt_in_only boolean not null default false
);

create table public.pledges (
  id bigint generated always as identity primary key,
  donor_name text not null check (char_length(donor_name) between 1 and 40),
  donor_avatar text,
  donor_city text not null,
  donor_lat double precision not null,
  donor_lng double precision not null,
  project_id integer not null references public.projects(id),
  tokens integer not null check (tokens > 0 and tokens <= 100000),
  is_demo boolean not null default false,
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.pledges enable row level security;

create policy "projects are public" on public.projects for select using (true);
create policy "pledges are public" on public.pledges for select using (true);
-- Demo donor path: anyone may pledge, but only as themselves (or anonymously) and never as seed data.
create policy "anyone can pledge" on public.pledges for insert to anon, authenticated
  with check (is_demo = false and (user_id is null or user_id = auth.uid()));

alter publication supabase_realtime add table public.pledges;

insert into public.projects (owner, repo, description, language, lat, lng, stars, opt_in_only) values
 ('openai','whisper','Robust speech recognition via large-scale weak supervision','Python',37.77,-122.42,78000,false),
 ('freeCodeCamp','freeCodeCamp','Learn to code for free','TypeScript',40.71,-74.01,410000,false),
 ('home-assistant','core','Open source home automation that puts local control first','Python',52.37,4.90,76000,false),
 ('django','django','The web framework for perfectionists with deadlines','Python',38.97,-95.24,83000,false),
 ('pytorch','pytorch','Tensors and dynamic neural networks in Python','Python',37.48,-122.15,88000,false),
 ('astral-sh','uv','An extremely fast Python package manager, written in Rust','Rust',40.73,-73.99,60000,false),
 ('astral-sh','ruff','An extremely fast Python linter and formatter','Rust',40.75,-73.98,38000,false),
 ('godotengine','godot','Multi-platform 2D and 3D game engine','C++',-34.60,-58.38,95000,true);

insert into public.pledges (donor_name, donor_city, donor_lat, donor_lng, project_id, tokens, is_demo, created_at)
select d.name, d.city, d.lat, d.lng, (1 + (row_number() over () % 8))::int,
       (array[2500,5000,12000,25000,40000,75000,100000,8000])[1 + (row_number() over () % 8)],
       true, now() - (row_number() over ()) * interval '7 minutes'
from (values
 ('ada','London',51.51,-0.13),('linus_fan','Helsinki',60.17,24.94),('mira.dev','Berlin',52.52,13.40),
 ('tomasz','Warsaw',52.23,21.01),('kenji','Tokyo',35.68,139.69),('priya','Bengaluru',12.97,77.59),
 ('lucas','São Paulo',-23.55,-46.63),('chloe','Paris',48.86,2.35),('sam_k','Toronto',43.65,-79.38),
 ('noor','Dubai',25.20,55.27),('jules','Lagos',6.52,3.38),('mei','Singapore',1.35,103.82),
 ('olu','Nairobi',-1.29,36.82),('fin','Dublin',53.35,-6.26),('ana','Madrid',40.42,-3.70),
 ('rafa','Mexico City',19.43,-99.13),('isla','Sydney',-33.87,151.21),('jun','Seoul',37.57,126.98),
 ('eva','Stockholm',59.33,18.07),('dev_dan','Austin',30.27,-97.74),('zara','Cape Town',-33.92,18.42),
 ('max','Zurich',47.38,8.54),('aria','Vancouver',49.28,-123.12),('omar','Cairo',30.04,31.24),
 ('lena','Vienna',48.21,16.37),('kai','Auckland',-36.85,174.76),('ada','London',51.51,-0.13),
 ('mira.dev','Berlin',52.52,13.40),('kenji','Tokyo',35.68,139.69),('priya','Bengaluru',12.97,77.59)
) as d(name, city, lat, lng);
