-- Agent sessions are ~1M tokens, so allow much bigger pledges.
alter table public.pledges drop constraint pledges_tokens_check;
alter table public.pledges add constraint pledges_tokens_check check (tokens > 0 and tokens <= 50000000);
alter table public.pledges add column agent text;
alter table public.pledges add column donor_country text;

-- Scale the demo pledges up to session-sized amounts.
update public.pledges set tokens = tokens * 20 where is_demo;

update public.pledges set donor_country = case donor_city
  when 'London' then 'United Kingdom' when 'Dublin' then 'Ireland' when 'Helsinki' then 'Finland'
  when 'Berlin' then 'Germany' when 'Warsaw' then 'Poland' when 'Tokyo' then 'Japan' when 'Bengaluru' then 'India'
  when 'São Paulo' then 'Brazil' when 'Paris' then 'France' when 'Toronto' then 'Canada' when 'Vancouver' then 'Canada'
  when 'Dubai' then 'UAE' when 'Lagos' then 'Nigeria' when 'Singapore' then 'Singapore' when 'Nairobi' then 'Kenya'
  when 'Madrid' then 'Spain' when 'Mexico City' then 'Mexico' when 'Sydney' then 'Australia' when 'Seoul' then 'South Korea'
  when 'Stockholm' then 'Sweden' when 'Austin' then 'United States' when 'Cape Town' then 'South Africa'
  when 'Zurich' then 'Switzerland' when 'Cairo' then 'Egypt' when 'Vienna' then 'Austria' when 'Auckland' then 'New Zealand'
  else 'United Kingdom' end;

alter table public.projects add column theme text not null default 'Developer tools';
update public.projects set theme = 'AI research' where repo in ('whisper', 'pytorch');
update public.projects set theme = 'Education' where repo = 'freeCodeCamp';
update public.projects set theme = 'Developer tools' where repo in ('uv', 'ruff', 'django');
update public.projects set theme = 'Home & community' where repo in ('core', 'godot');

insert into public.projects (owner, repo, description, language, lat, lng, stars, opt_in_only, theme) values
 ('openmrs','openmrs-core','Open medical records system used by clinics in low-resource settings','Java',39.77,-86.16,1600,false,'Healthcare'),
 ('OHDSI','WhiteRabbit','Tools for turning health data into research-ready form','Java',40.81,-73.96,200,false,'Healthcare'),
 ('Project-MONAI','MONAI','AI toolkit for medical imaging research','Python',51.5,-0.12,6500,false,'Healthcare'),
 ('scikit-learn','scikit-learn','Machine learning in Python, the classic toolkit','Python',48.71,2.17,62000,false,'Science & academia'),
 ('numpy','numpy','The fundamental package for scientific computing','Python',37.87,-122.26,29000,false,'Science & academia'),
 ('astropy','astropy','Astronomy and astrophysics core library','Python',38.99,-76.94,4700,false,'Science & academia'),
 ('huggingface','transformers','State-of-the-art models for text, vision and audio','Python',40.74,-73.99,150000,false,'AI research'),
 ('ggml-org','llama.cpp','LLM inference in C/C++ on any hardware','C++',42.70,23.32,80000,false,'AI research'),
 ('openclimatefix','open-source-quartz-solar-forecast','Open solar power forecasting for the grid','Python',51.51,-0.13,100,false,'Climate'),
 ('PyPSA','PyPSA','Modelling energy systems for a low-carbon future','Python',49.01,8.40,1500,false,'Climate');
