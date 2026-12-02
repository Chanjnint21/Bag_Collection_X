-- ============ TABLES ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(10,2) not null check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  category_id uuid references public.categories(id) on delete set null,
  image_url text,
  created_at timestamptz not null default now()
);
create index on public.products (category_id);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_contact text not null check (char_length(customer_contact) between 3 and 200),
  quantity integer not null default 1 check (quantity between 1 and 999),
  message text check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'replied')),
  created_at timestamptz not null default now()
);
create index on public.inquiries (created_at desc);

-- Phase 2 ready: customer login, wishlists and orders can reference profiles.id
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Auto-create a profile for every new auth user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check (security definer avoids RLS recursion on profiles)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ============ RLS ============
alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.inquiries  enable row level security;
alter table public.profiles   enable row level security;

create policy "public read categories" on public.categories for select using (true);
create policy "public read products"   on public.products   for select using (true);
create policy "admin all categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all products"   on public.products   for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Anyone may submit an inquiry (only as a fresh 'new' row); only admins can read/update/delete.
create policy "public insert inquiries" on public.inquiries for insert to anon, authenticated
  with check (status = 'new');
create policy "admin all inquiries" on public.inquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Users read their own profile (needed for the admin check) but cannot change their role.
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "admin all profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============ STORAGE ============
insert into storage.buckets (id, name, public) values ('bag-images', 'bag-images', true) on conflict do nothing;
create policy "public read bag images" on storage.objects for select using (bucket_id = 'bag-images');
create policy "admin write bag images" on storage.objects for all to authenticated
  using (bucket_id = 'bag-images' and public.is_admin()) with check (bucket_id = 'bag-images' and public.is_admin());

-- ============ SEED ============
insert into public.categories (name, slug) values
  ('Tote Bags','tote-bags'), ('Crossbody','crossbody'), ('Backpacks','backpacks'), ('Travel','travel');

-- ============ MAKE YOURSELF ADMIN ============
-- 1) Dashboard > Authentication > Users > Add user (email + password, auto-confirm).
-- 2) Then run:
--    update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
-- Also disable public sign-ups (Authentication > Providers > Email) until Phase 2.
