insert into public.projects (owner, repo, description, language, lat, lng, stars, theme) values
 ('microsoft','vscode','The open-source code editor','TypeScript',47.64,-122.13,170000,'Developer tools'),
 ('rust-lang','rust','A language empowering everyone to build reliable software','Rust',37.77,-122.42,100000,'Developer tools'),
 ('nodejs','node','JavaScript runtime built on V8','JavaScript',37.77,-122.42,108000,'Developer tools'),
 ('vercel','next.js','The React framework','JavaScript',37.78,-122.40,128000,'Developer tools'),
 ('supabase','supabase','The Postgres development platform','TypeScript',1.35,103.82,80000,'Developer tools'),
 ('ollama','ollama','Run large language models locally','Go',37.77,-122.42,120000,'AI research'),
 ('langchain-ai','langchain','Build context-aware reasoning applications','Python',37.77,-122.42,100000,'AI research'),
 ('google-deepmind','alphafold','Open source code for AlphaFold protein structure prediction','Python',51.53,-0.13,13000,'Science & academia'),
 ('biopython','biopython','Freely available tools for biological computation','Python',52.2,0.12,4500,'Science & academia'),
 ('jupyterlab','jupyterlab','The next-generation notebook interface','TypeScript',37.87,-122.26,14000,'Science & academia'),
 ('opencv','opencv','Open source computer vision library','C++',37.39,-122.08,80000,'AI research'),
 ('openemr','openemr','Popular open source electronic health records','PHP',47.61,-122.33,3500,'Healthcare'),
 ('dcm4che','dcm4chee-arc-light','Open source medical imaging archive','Java',48.21,16.37,800,'Healthcare'),
 ('Khan','perseus','Exercise and question rendering for Khan Academy','TypeScript',37.39,-122.08,1400,'Education'),
 ('moodle','moodle','The world''s open source learning platform','PHP',-31.95,115.86,6000,'Education'),
 ('wikimedia','mediawiki','The software behind Wikipedia','PHP',37.79,-122.40,4200,'Education'),
 ('openstreetmap','openstreetmap-website','The website and API behind OpenStreetMap','Ruby',51.51,-0.13,2300,'Home & community'),
 ('signalapp','Signal-Android','Private messenger for Android','Java',37.77,-122.42,26000,'Home & community'),
 ('blender','blender','Free and open 3D creation suite','C',52.37,4.9,14000,'Home & community'),
 ('owid','owid-grapher','Our World in Data charts and data explorer','TypeScript',51.75,-1.25,1400,'Climate'),
 ('carbon-app','carbon-app','Track and reduce your carbon footprint','JavaScript',59.33,18.07,200,'Climate'),
 ('electricitymaps','electricitymaps-contrib','Real-time carbon intensity of electricity','Python',55.68,12.57,3600,'Climate');

-- 10,000 demo donors, each with one or two session-sized pledges.
with countries(idx, city, country, lat, lng) as (
  values (0,'London','United Kingdom',51.51,-0.13),(1,'Berlin','Germany',52.52,13.40),(2,'San Francisco','United States',37.77,-122.42),
  (3,'Bengaluru','India',12.97,77.59),(4,'Tokyo','Japan',35.68,139.69),(5,'São Paulo','Brazil',-23.55,-46.63),(6,'Paris','France',48.86,2.35),
  (7,'Toronto','Canada',43.65,-79.38),(8,'Lagos','Nigeria',6.52,3.38),(9,'Sydney','Australia',-33.87,151.21),(10,'Seoul','South Korea',37.57,126.98),
  (11,'Stockholm','Sweden',59.33,18.07),(12,'Madrid','Spain',40.42,-3.70),(13,'Warsaw','Poland',52.23,21.01),(14,'Nairobi','Kenya',-1.29,36.82),
  (15,'New York','United States',40.71,-74.01),(16,'Manchester','United Kingdom',53.48,-2.24),(17,'Singapore','Singapore',1.35,103.82)
), adj(a) as (select unnest(array['brave','swift','clever','cosmic','lucky','mighty','nimble','sunny','quiet','bold','gentle','wild'])),
noun(n) as (select unnest(array['otter','falcon','panda','comet','fox','badger','koala','lynx','heron','orca','yak','wren']))
insert into public.pledges (donor_name, donor_city, donor_country, donor_lat, donor_lng, project_id, tokens, is_demo, agent, created_at)
select (array['brave','swift','clever','cosmic','lucky','mighty','nimble','sunny','quiet','bold','gentle','wild'])[1 + (g % 12)]
       || '_' || (array['otter','falcon','panda','comet','fox','badger','koala','lynx','heron','orca','yak','wren'])[1 + ((g / 12) % 12)]
       || (g / 144)::text,
       c.city, c.country, c.lat, c.lng,
       (select id from public.projects order by id offset (abs(hashint4(g * 7 + k)) % (select count(*) from public.projects)) limit 1),
       (array[500000,1000000,1000000,2000000,3000000])[1 + abs(hashint4(g + k * 31)) % 5],
       true,
       (array['claude-code','codex','devin','claude-code','jules'])[1 + abs(hashint4(g * 3 + k)) % 5],
       now() - (abs(hashint4(g * 13 + k)) % 43200) * interval '1 minute'
from generate_series(1, 10000) g
cross join generate_series(1, 2) k
join countries c on c.idx = abs(hashint4(g)) % 18
where k = 1 or g % 3 = 0;

create view public.project_totals with (security_invoker = true) as
  select project_id, sum(tokens)::bigint as tokens from public.pledges group by project_id;
create view public.donor_totals with (security_invoker = true) as
  select donor_name, max(donor_avatar) as donor_avatar, max(donor_city) as donor_city, sum(tokens)::bigint as tokens, count(*)::int as pledges
  from public.pledges group by donor_name order by 4 desc limit 200;
create view public.country_totals with (security_invoker = true) as
  select coalesce(donor_country, 'United Kingdom') as country, sum(tokens)::bigint as tokens from public.pledges group by 1;
create view public.stats with (security_invoker = true) as
  select sum(tokens)::bigint as total_tokens, count(distinct donor_name)::int as donors from public.pledges;
