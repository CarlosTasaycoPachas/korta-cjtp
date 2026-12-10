-- ============================================================================
-- KORTA (By CJTP Systems) — Blindaje de Producción y Bandeja de Solicitudes
-- Ejecuta este script en Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Nuevas columnas para Solicitudes de Barberos, Privacidad de WhatsApp y Correo
alter table public.barbers
  add column if not exists approval_status text not null default 'approved'
    check (approval_status in ('pending', 'approved')),
  add column if not exists show_whatsapp boolean not null default true,
  add column if not exists email text;

-- 2. Tabla de Alertas Push exclusivas para el Propietario (CJTP Systems)
create table if not exists public.admin_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- 3. Tabla ligera de Configuración Global (Comunicados de actualización a barberos)
create table if not exists public.system_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.system_settings (key, value)
values ('barber_announcement', '')
on conflict (key) do nothing;

grant all on table public.admin_push_subscriptions to anon, authenticated, service_role;
grant all on table public.system_settings to anon, authenticated, service_role;

alter table public.admin_push_subscriptions enable row level security;
alter table public.system_settings enable row level security;

drop policy if exists "Acceso general admin_push" on public.admin_push_subscriptions;
create policy "Acceso general admin_push" on public.admin_push_subscriptions for all using (true) with check (true);

drop policy if exists "Acceso general system_settings" on public.system_settings;
create policy "Acceso general system_settings" on public.system_settings for all using (true) with check (true);

-- ============================================================================
-- OPCIONAL (CANDADO TOTAL): Cuando agregues SUPABASE_SERVICE_ROLE_KEY en Vercel,
-- ejecuta estas 6 líneas solas para cerrar por completo la llave pública:
-- ============================================================================
-- drop policy if exists "Acceso general barbers" on public.barbers;
-- drop policy if exists "Acceso general clients" on public.clients;
-- drop policy if exists "Acceso general visits" on public.visits;
-- drop policy if exists "Acceso general push_subscriptions" on public.push_subscriptions;
-- drop policy if exists "Acceso general admin_push" on public.admin_push_subscriptions;
-- drop policy if exists "Acceso general system_settings" on public.system_settings;
