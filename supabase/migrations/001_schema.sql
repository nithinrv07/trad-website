-- KARAIKUDI – heritage photography gallery schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Money is stored in paise (integer) to match Razorpay.

create extension if not exists "pgcrypto";

-- ───────────────────────────── Profiles & roles ─────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ───────────────────────────── Catalogue ─────────────────────────────
create table if not exists public.print_sizes (
  id text primary key,
  label text not null,
  width_in numeric not null,
  height_in numeric not null,
  price_multiplier numeric not null check (price_multiplier > 0),
  frame_multiplier numeric not null check (frame_multiplier > 0),
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists public.frame_options (
  id text primary key,
  name text not null,
  description text not null default '',
  color text not null default '#6b3f22',
  finish text not null default 'wood' check (finish in ('wood','gold','black','ivory','rosewood')),
  moulding_cm numeric not null default 4,
  base_price_paise int not null check (base_price_paise >= 0),
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  photographer text not null,
  photographer_bio text,
  description text not null default '',
  story text not null default '',
  category text not null check (category in ('heritage','nature','architecture','people','black-white','wildlife','travel','festivals')),
  location text,
  year int,
  base_price_paise int not null check (base_price_paise > 0),
  digital_price_paise int not null check (digital_price_paise > 0),
  formats text[] not null default array['digital','print','framed'],
  width int not null,
  height int not null,
  thumb_path text not null,     -- public bucket
  preview_path text not null,   -- public bucket
  original_path text,           -- private bucket, delivered via signed URL after payment
  is_featured boolean not null default false,
  is_sample boolean not null default false,
  is_published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists photos_category_idx on public.photos(category) where is_published;

-- ───────────────────────────── Customer data ─────────────────────────────
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text,
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, photo_id)
);

-- ───────────────────────────── Orders & payments ─────────────────────────────
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','payment_failed','refunded')),
  subtotal_paise int not null,
  shipping_paise int not null,
  total_paise int not null,
  currency text not null default 'INR',
  shipping_address jsonb,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_user_idx on public.orders(user_id, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  photo_id uuid references public.photos(id) on delete set null,
  title text not null,
  thumb_url text,
  format text not null check (format in ('digital','print','framed')),
  size_id text,
  size_label text,
  frame_id text,
  frame_name text,
  unit_price_paise int not null,
  quantity int not null check (quantity between 1 and 10),
  line_total_paise int not null
);

create table if not exists public.order_events (
  id bigserial primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  razorpay_order_id text not null,
  razorpay_payment_id text,
  amount_paise int not null,
  status text not null,            -- captured | authorized | failed | refunded
  method text,
  verified_via text not null,      -- checkout_signature | webhook | client_failure_report
  error_description text,
  raw jsonb,
  created_at timestamptz not null default now(),
  unique (razorpay_payment_id, status)
);

-- ───────────────────────────── Row-level security ─────────────────────────────
alter table public.profiles enable row level security;
alter table public.print_sizes enable row level security;
alter table public.frame_options enable row level security;
alter table public.photos enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.payments enable row level security;

-- Catalogue: anyone may read what is published/active. Writes go through the API (service role).
drop policy if exists "read published photos" on public.photos;
create policy "read published photos" on public.photos for select using (is_published or public.is_admin());
drop policy if exists "read sizes" on public.print_sizes;
create policy "read sizes" on public.print_sizes for select using (true);
drop policy if exists "read frames" on public.frame_options;
create policy "read frames" on public.frame_options for select using (true);

-- Profiles: a user reads and edits their own row; the role column is protected below.
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

-- Addresses & wishlist: fully owned by the user.
drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own wishlist" on public.wishlist_items;
create policy "own wishlist" on public.wishlist_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Orders: users may only read their own. Creation and status changes happen server-side only.
drop policy if exists "own orders read" on public.orders;
create policy "own orders read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "own order items read" on public.order_items;
create policy "own order items read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
drop policy if exists "own order events read" on public.order_events;
create policy "own order events read" on public.order_events for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
drop policy if exists "admin payments read" on public.payments;
create policy "admin payments read" on public.payments for select using (public.is_admin());

-- ───────────────────────────── Storage ─────────────────────────────
insert into storage.buckets (id, name, public) values ('photos-public', 'photos-public', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('photos-originals', 'photos-originals', false)
  on conflict (id) do nothing;
-- No storage policies are granted to anon/authenticated for writes: uploads go through the API
-- with the service role, and originals are only ever served as short-lived signed URLs.
