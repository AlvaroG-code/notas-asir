-- Cuánto vale cada tarea o examen: % de la nota final de la asignatura.
-- Vacío = se reparte a partes iguales lo que quede libre de su categoría.
alter table public.entradas
  add column if not exists porcentaje numeric(5,2) check (porcentaje between 0 and 100);
