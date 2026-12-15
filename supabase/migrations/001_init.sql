-- Mis notas ASIR · esquema de la base de datos
-- Ejecutar en Supabase → SQL Editor → New query → pegar y "Run".

create table if not exists public.asignaturas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  nombre        text not null,
  abreviatura   text not null,
  color         text not null default '#6d28d9',
  peso_examenes int  not null default 60 check (peso_examenes between 0 and 100),
  peso_tareas   int  not null default 40 check (peso_tareas between 0 and 100),
  orden         int  not null default 0,
  creada_en     timestamptz not null default now()
);

create table if not exists public.entradas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  asignatura_id  uuid not null references public.asignaturas on delete cascade,
  tipo           text not null check (tipo in ('tarea','examen')),
  titulo         text not null,
  notas          text not null default '',
  fecha_entrega  timestamptz,
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente','en_progreso','entregada','corregida')),
  nota           numeric(4,2) check (nota between 0 and 10),
  recordatorios  int[] not null default '{1440,120}',  -- minutos antes de la fecha
  creada_en      timestamptz not null default now()
);
create index if not exists entradas_fecha_idx on public.entradas (fecha_entrega);

create table if not exists public.push_subs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint  text not null unique,
  p256dh    text not null,
  auth      text not null,
  creada_en timestamptz not null default now()
);

create table if not exists public.avisos_enviados (
  entrada_id uuid not null references public.entradas on delete cascade,
  minutos    int  not null,
  enviado_en timestamptz not null default now(),
  primary key (entrada_id, minutos)
);

-- Seguridad: cada usuario solo ve y toca sus propias filas
alter table public.asignaturas     enable row level security;
alter table public.entradas        enable row level security;
alter table public.push_subs       enable row level security;
alter table public.avisos_enviados enable row level security; -- solo la Edge Function (service_role)

create policy "propias" on public.asignaturas for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "propias" on public.entradas for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "propias" on public.push_subs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
