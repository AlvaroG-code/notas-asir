-- Programa la Edge Function "enviar-avisos" cada hora (en punto).
-- La función se despliega con --no-verify-jwt: no hace falta poner ninguna clave aquí.
-- Es segura de llamar: solo envía los avisos que ya tocan y nunca repite uno.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'enviar-avisos',
  '0 * * * *',
  $$
  select net.http_post(
    url     := 'https://hdpqvqcvfyhbfwzkxvkm.supabase.co/functions/v1/enviar-avisos',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body    := '{}'::jsonb
  );
  $$
);
