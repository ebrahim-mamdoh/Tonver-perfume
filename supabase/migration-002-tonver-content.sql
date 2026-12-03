-- =========================================================
-- 002 — product page fields + editable site content (Tonver)
-- Safe to run more than once.
-- =========================================================
alter table public.products
  add column if not exists size           text default '100ml',
  add column if not exists tagline_en     text,
  add column if not exists tagline_ar     text,
  add column if not exists inspired_en    text,
  add column if not exists inspired_ar    text,
  add column if not exists description_en text,
  add column if not exists description_ar text,
  add column if not exists notes_en       text,
  add column if not exists notes_ar       text,
  add column if not exists performance_en text,
  add column if not exists performance_ar text;

-- Home banners, announcement, social links, info pages (one row, id = 1)
create table if not exists public.site_content (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists "site_content_read"   on public.site_content;
drop policy if exists "site_content_insert" on public.site_content;
drop policy if exists "site_content_update" on public.site_content;
create policy "site_content_read"   on public.site_content for select using (true);
create policy "site_content_insert" on public.site_content for insert to authenticated with check (public.is_admin());
create policy "site_content_update" on public.site_content for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
