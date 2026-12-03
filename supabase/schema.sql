-- =========================================================
-- SUPABASE SETUP — run this whole file once in:
-- Supabase Dashboard → SQL Editor → New query → Run
-- Safe to re-run.
-- =========================================================

-- ---------- 1) Products table ----------
create table if not exists public.products (
  id            bigint generated always as identity primary key,
  name_en       text        not null,
  name_ar       text,
  price         numeric(10,2) not null check (price >= 0),
  compare_price numeric(10,2) check (compare_price is null or compare_price >= 0),
  image         text,
  image2        text,
  sold_out      boolean     not null default false,
  published     boolean     not null default true,
  category      text        check (category is null or category in ('him','her','unisex','bundle')),
  position      integer     not null default 0,
  best_rank     integer     not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists products_position_idx on public.products (position);

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- ---------- 2) Admins list (who can edit products) ----------
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;

-- ---------- 3) Row Level Security ----------
alter table public.products enable row level security;
alter table public.admins   enable row level security;   -- no policies = not readable from the browser

drop policy if exists "products_read"   on public.products;
drop policy if exists "products_insert" on public.products;
drop policy if exists "products_update" on public.products;
drop policy if exists "products_delete" on public.products;

-- everyone can see published products; admins see all
create policy "products_read" on public.products
  for select using (published or public.is_admin());

create policy "products_insert" on public.products
  for insert to authenticated with check (public.is_admin());

create policy "products_update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "products_delete" on public.products
  for delete to authenticated using (public.is_admin());

-- table grants (new Supabase projects do not grant these automatically)
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 4) Storage bucket for product images ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product_images_read"   on storage.objects;
drop policy if exists "product_images_insert" on storage.objects;
drop policy if exists "product_images_update" on storage.objects;
drop policy if exists "product_images_delete" on storage.objects;

create policy "product_images_read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "product_images_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());

create policy "product_images_update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());

create policy "product_images_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- ---------- 5) YOUR ADMIN EMAIL ----------
-- Replace with the email you create in Authentication → Users
insert into public.admins (email) values ('admin@example.com')
on conflict (email) do nothing;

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

-- 003 — product reviews (Judge.me-style)
-- Customers can submit (hidden until approved); admins manage all.
-- =========================================================
create table if not exists public.reviews (
  id          bigint generated always as identity primary key,
  product_id  bigint references public.products(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  email       text check (email is null or char_length(email) <= 120),
  rating      smallint not null check (rating between 1 and 5),
  title       text check (title is null or char_length(title) <= 120),
  body        text not null check (char_length(body) between 1 and 2000),
  verified    boolean not null default false,
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists reviews_product_idx on public.reviews (product_id, published, created_at desc);
alter table public.reviews enable row level security;

drop policy if exists "reviews_read_published" on public.reviews;
drop policy if exists "reviews_read_admin"     on public.reviews;
drop policy if exists "reviews_submit"         on public.reviews;
drop policy if exists "reviews_admin_insert"   on public.reviews;
drop policy if exists "reviews_admin_update"   on public.reviews;
drop policy if exists "reviews_admin_delete"   on public.reviews;
create policy "reviews_read_published" on public.reviews for select using (published);
create policy "reviews_read_admin"     on public.reviews for select to authenticated using (public.is_admin());
-- customers: new reviews always start hidden and unverified
create policy "reviews_submit"         on public.reviews for insert to anon, authenticated
  with check (published = false and verified = false);
create policy "reviews_admin_insert"   on public.reviews for insert to authenticated with check (public.is_admin());
create policy "reviews_admin_update"   on public.reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reviews_admin_delete"   on public.reviews for delete to authenticated using (public.is_admin());

-- public never reads emails
grant select (id, product_id, name, rating, title, body, verified, published, created_at) on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;
grant insert (product_id, name, email, rating, title, body, verified, published) on public.reviews to anon;
