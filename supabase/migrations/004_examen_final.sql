-- Marca qué examen es el final de la asignatura. Los demás exámenes son parciales.
alter table public.entradas
  add column if not exists es_final boolean not null default false;
