-- ============================================================================
-- KORTA (By CJTP Systems) — Esquema Completo de Base de Datos (Supabase)
-- Costo S/ 0.00 • Optimizado para Barberos Independientes
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABLA DE BARBEROS (Cada barbero tiene su propio QR permanente y estilo)
create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  shop_name text,
  phone text not null,
  access_pin text not null default '1234',
  logo_url text,
  theme_color text not null default '#f59e0b',
  cuts_catalog jsonb not null default '["Low Fade", "Mid Fade", "High Fade", "Taper Fade", "Mullet", "Clásico"]'::jsonb,
  extras_catalog jsonb not null default '["+ Barba", "+ Cejas", "+ Diseño"]'::jsonb,
  rewards_enabled boolean not null default true,
  rewards_goal integer not null default 10 check (rewards_goal >= 2 and rewards_goal <= 30),
  reward_description text not null default 'Corte #11 Gratis',
  reminder_days integer not null default 14 check (reminder_days >= 3 and reminder_days <= 60),
  cooldown_days integer not null default 3 check (cooldown_days >= 1 and cooldown_days <= 15),
  instagram_url text,
  tiktok_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_barbers_slug on public.barbers(slug);

-- 2. TABLA DE CLIENTES (Identificados por celular de 9 dígitos por barbero)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers(id) on delete cascade,
  phone text not null,
  name text not null,
  stamps_count integer not null default 0 check (stamps_count >= 0),
  total_visits integer not null default 0 check (total_visits >= 0),
  rewards_redeemed integer not null default 0 check (rewards_redeemed >= 0),
  last_cut text,
  last_extras jsonb not null default '[]'::jsonb,
  last_visit_at timestamptz,
  next_reminder_at timestamptz,
  reminder_sent boolean not null default false,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  constraint uq_client_per_barber unique (barber_id, phone)
);

create index if not exists idx_clients_barber_phone on public.clients(barber_id, phone);
create index if not exists idx_clients_reminder on public.clients(next_reminder_at, reminder_sent);

-- 3. TABLA DE VISITAS / CORTES (Historial y control anti-errores / anulaciones)
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  cut_name text not null,
  is_custom_cut boolean not null default false,
  extras jsonb not null default '[]'::jsonb,
  source text not null default 'qr' check (source in ('qr', 'manual', 'redeem')),
  status text not null default 'valid' check (status in ('valid', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_visits_barber_date on public.visits(barber_id, created_at desc);
create index if not exists idx_visits_client_date on public.visits(client_id, created_at desc);

-- 4. TABLA DE SUSCRIPCIONES WEB PUSH (Notificaciones en barra superior sin instalar app)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  barber_id uuid not null references public.barbers(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_client on public.push_subscriptions(client_id);

-- 5. BUCKET PÚBLICO PARA LOGOS DE BARBEROS
insert into storage.buckets (id, name, public)
values ('barber-logos', 'barber-logos', true)
on conflict (id) do nothing;

-- Políticas de lectura/escritura abierta gestionada desde el servidor Next.js
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

alter table public.barbers enable row level security;
alter table public.clients enable row level security;
alter table public.visits enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "Acceso general barbers" on public.barbers;
create policy "Acceso general barbers" on public.barbers for all using (true) with check (true);

drop policy if exists "Acceso general clients" on public.clients;
create policy "Acceso general clients" on public.clients for all using (true) with check (true);

drop policy if exists "Acceso general visits" on public.visits;
create policy "Acceso general visits" on public.visits for all using (true) with check (true);

drop policy if exists "Acceso general push_subscriptions" on public.push_subscriptions;
create policy "Acceso general push_subscriptions" on public.push_subscriptions for all using (true) with check (true);

drop policy if exists "Logos publicos lectura" on storage.objects;
create policy "Logos publicos lectura" on storage.objects for select using (bucket_id = 'barber-logos');

drop policy if exists "Logos subida libre" on storage.objects;
create policy "Logos subida libre" on storage.objects for insert with check (bucket_id = 'barber-logos');

-- 6. BARBERO INICIAL DE PRUEBA (Chincha Alta)
insert into public.barbers (
  slug,
  name,
  shop_name,
  phone,
  access_pin,
  theme_color,
  rewards_enabled,
  rewards_goal,
  reward_description,
  reminder_days
)
values (
  'mateo-barber',
  'Mateo Barber',
  'Chincha Alta',
  '987654321',
  '1234',
  '#f59e0b',
  true,
  10,
  'Corte #11 Gratis',
  14
)
on conflict (slug) do nothing;
