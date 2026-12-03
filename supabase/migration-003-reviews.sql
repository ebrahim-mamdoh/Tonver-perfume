-- =========================================================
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
