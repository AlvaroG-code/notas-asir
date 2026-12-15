// Edge Function: cada hora (pg_cron) busca recordatorios que toca mandar y los envía por Web Push.
// Secretos necesarios (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (p. ej. mailto:tu@correo.com)
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya vienen puestas por Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

function cuando(min: number) {
  if (min >= 1440) { const d = Math.round(min / 1440); return d === 1 ? 'mañana' : `en ${d} días` }
  const h = Math.round(min / 60); return h === 1 ? 'en 1 hora' : `en ${h} horas`
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  // Modo prueba: {"prueba": true} con la sesión del usuario → le manda un aviso solo a sus dispositivos
  const cuerpo = await req.json().catch(() => ({}))
  if (cuerpo?.prueba) {
    const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const { data: u } = await db.auth.getUser(jwt)
    if (!u?.user) return new Response('No autorizado', { status: 401, headers: CORS })
    const { data: subs } = await db.from('push_subs').select('*').eq('user_id', u.user.id)
    let ok = 0
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: '🔔 Mis notas ASIR', body: '¡Las notificaciones funcionan! Así te llegarán los recordatorios.', tag: 'prueba' }))
        ok++
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await db.from('push_subs').delete().eq('id', s.id)
      }
    }
    return Response.json({ dispositivos: subs?.length ?? 0, enviados: ok }, { headers: CORS })
  }

  const ahora = new Date()
  const hasta = new Date(ahora.getTime() + 7 * 86_400_000 + 3_600_000) // máximo aviso: 1 semana

  const { data: entradas, error } = await db
    .from('entradas')
    .select('id, user_id, titulo, tipo, fecha_entrega, recordatorios, asignaturas(abreviatura)')
    .in('estado', ['pendiente', 'en_progreso'])
    .gt('fecha_entrega', ahora.toISOString())
    .lte('fecha_entrega', hasta.toISOString())
  if (error) return new Response(error.message, { status: 500 })

  let enviados = 0
  for (const e of entradas ?? []) {
    const fecha = new Date(e.fecha_entrega)
    // El aviso más cercano que ya ha llegado su momento
    const tocan = (e.recordatorios as number[]).filter(m => fecha.getTime() - m * 60_000 <= ahora.getTime())
    if (!tocan.length) continue
    const min = Math.min(...tocan)

    const { data: ya } = await db.from('avisos_enviados').select('minutos').eq('entrada_id', e.id).in('minutos', tocan)
    if (ya?.length) {
      // Si ya se mandó uno igual o más cercano, no repetimos
      if (ya.some(r => r.minutos <= min)) continue
    }

    const { data: subs } = await db.from('push_subs').select('*').eq('user_id', e.user_id)
    const asig = (e.asignaturas as { abreviatura?: string } | null)?.abreviatura ?? ''
    const hora = fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })
    const payload = JSON.stringify({
      title: `${e.tipo === 'examen' ? '📄 Examen' : '📝 Tarea'} ${asig}: ${e.titulo}`,
      body: `Es ${cuando(Math.round((fecha.getTime() - ahora.getTime()) / 60_000))} (${hora})`,
      tag: e.id,
      url: '/',
    })

    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload)
        enviados++
      } catch (err) {
        // 404/410 = la suscripción ya no existe (se desinstaló la app, etc.)
        const code = (err as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await db.from('push_subs').delete().eq('id', s.id)
      }
    }
    // Marcamos como enviados todos los avisos que ya han vencido para esta entrada
    await db.from('avisos_enviados').upsert(tocan.map(m => ({ entrada_id: e.id, minutos: m })))
  }
  return Response.json({ revisadas: entradas?.length ?? 0, enviados })
})
