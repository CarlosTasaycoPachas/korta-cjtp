-- ============================================================================
-- KORTA (By CJTP Systems) — Cola Virtual Inteligente y Semáforo de Silla
-- Ejecuta este script en Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

alter table public.barbers
  add column if not exists chair_status text not null default 'free'
    check (chair_status in ('free', 'busy', 'break')),
  add column if not exists busy_since timestamptz,
  add column if not exists default_cut_minutes integer not null default 35;

create table if not exists public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers(id) on delete cascade,
  client_phone text not null,
  client_name text not null,
  cut_name text not null,
  estimated_minutes integer not null default 35,
  status text not null default 'waiting' check (status in ('waiting', 'in_chair', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_queue_barber_status on public.queue_entries(barber_id, status, created_at asc);

grant all on table public.queue_entries to anon, authenticated, service_role;
