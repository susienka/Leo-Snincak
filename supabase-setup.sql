-- Spusti raz v SQL Editore nového Supabase projektu.
create table public.portfolio_admins (
    user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from public, anon, authenticated;
grant select on public.portfolio_admins to authenticated;
create policy "Admin can read own membership" on public.portfolio_admins
    for select to authenticated using (user_id = (select auth.uid()));

create table public.portfolio_projects (
    id uuid primary key default gen_random_uuid(),
    title text not null check (length(trim(title)) between 1 and 120),
    description text not null check (length(trim(description)) between 1 and 2000),
    live_url text,
    tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
    images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
    sort_order integer not null default 0,
    created_at timestamptz not null default now()
);

alter table public.portfolio_projects enable row level security;
revoke all on public.portfolio_projects from public, anon, authenticated;
grant select on public.portfolio_projects to anon, authenticated;
grant insert, update, delete on public.portfolio_projects to authenticated;
create policy "Projects are public" on public.portfolio_projects
    for select to anon, authenticated using (true);
create policy "Admins can insert projects" on public.portfolio_projects
    for insert to authenticated with check (
        exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );
create policy "Admins can update projects" on public.portfolio_projects
    for update to authenticated using (
        exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    ) with check (
        exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );
create policy "Admins can delete projects" on public.portfolio_projects
    for delete to authenticated using (
        exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-images', 'portfolio-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

create policy "Admins can upload portfolio images" on storage.objects
    for insert to authenticated with check (
        bucket_id = 'portfolio-images'
        and exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );
create policy "Admins can list portfolio images" on storage.objects
    for select to authenticated using (
        bucket_id = 'portfolio-images'
        and exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );
create policy "Admins can delete portfolio images" on storage.objects
    for delete to authenticated using (
        bucket_id = 'portfolio-images'
        and exists (select 1 from public.portfolio_admins where user_id = (select auth.uid()))
    );

insert into public.portfolio_projects (id, title, description, live_url, tags, sort_order) values
('00000000-0000-4000-8000-000000000001', 'REDMIT.eu & RedmitGO',
 'Kompletný web pre jazykovú lektorku nemčiny, interaktívna vzdelávacia platforma a integrovaný e-shop s napojením na platobnú bránu Stripe pre predaj digitálnych pracovných zošitov.',
 'https://redmit.eu',
 '[{"name":"Web design","color":"neutral","tooltip":"Moderný a prehľadný vzhľad stránky na mieru, ktorý funguje na mobile aj počítači."},{"name":"Stripe","color":"violet","tooltip":"Platobná brána na prijímanie platieb kartou a podporovanými digitálnymi peňaženkami."},{"name":"PHP","color":"neutral","tooltip":"Jazyk na serveri, ktorý môže zabezpečovať formuláre, e-shopy a prihlasovanie."},{"name":"E-commerce","color":"cyan","tooltip":"Riešenie na predaj produktov alebo služieb cez internet."}]'::jsonb, 0),
('00000000-0000-4000-8000-000000000002', 'Rodinný Vianočný Portál',
 'Interaktívna webová aplikácia so živými notifikáciami, wishlistom a rezerváciou darčekov v reálnom čase (Secret Santa systém) napojená na databázu.',
 null,
 '[{"name":"Supabase","color":"green","tooltip":"Cloudová databáza pre ukladanie dát a aktualizácie v reálnom čase."},{"name":"Real-time DB","color":"cyan","tooltip":"Zmeny v dátach sa zobrazujú používateľom priebežne bez obnovovania stránky."},{"name":"GitHub Pages","color":"neutral","tooltip":"Hosting na zverejnenie statickej webovej stránky."}]'::jsonb, 1),
('00000000-0000-4000-8000-000000000003', 'Interaktívna príprava na prijímačky',
 'Webová kvízová platforma s časovačom a automatickým vyhodnocovaním testov pre žiakov 9. ročníka s okamžitou spätnou väzbou.',
 null,
 '[{"name":"JavaScript","color":"yellow","tooltip":"Technológia, ktorá stránke pridáva interaktivitu a dynamické funkcie."},{"name":"UI/UX","color":"neutral","tooltip":"Premyslený vzhľad a ovládanie, aby sa návštevníci na stránke ľahko vyznali."},{"name":"Logika","color":"violet","tooltip":"Pravidlá, podľa ktorých aplikácia reaguje a spracováva údaje."}]'::jsonb, 2),
('00000000-0000-4000-8000-000000000004', 'Second Monitor Hub (Desktop App)',
 'Vlastná desktopová utilita pre Windows na rýchle prepínanie zvukových výstupov a praktické systémové skratky pri práci na dvoch monitoroch.',
 null,
 '[{"name":"Electron","color":"cyan","tooltip":"Technológia na tvorbu desktopových aplikácií pomocou webových nástrojov."},{"name":"Node.js","color":"green","tooltip":"Prostredie na spúšťanie JavaScriptu mimo prehliadača, napríklad v desktopovej aplikácii."},{"name":"Windows Utility","color":"neutral","tooltip":"Praktický nástroj určený pre počítače so systémom Windows."}]'::jsonb, 3);
