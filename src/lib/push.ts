import { supabase } from './supabase'

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

export const pushSoportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
/** En iPhone solo hay push si la web está instalada en la pantalla de inicio */
export const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

function b64aUint8(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

export async function activarPush(): Promise<string> {
  if (!pushSoportado()) {
    return esIOS() && !instalada()
      ? 'En iPhone primero añade la app a la pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrela desde ahí.'
      : 'Este navegador no admite notificaciones.'
  }
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return 'No has dado permiso para las notificaciones.'
  if (!supabase || !VAPID) return 'Permiso dado. Para recibir avisos con la app cerrada falta configurar Supabase y la clave VAPID (ver README).'

  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aUint8(VAPID) }))
  const j = sub.toJSON()
  const { error } = await supabase.from('push_subs').upsert(
    { endpoint: j.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth },
    { onConflict: 'endpoint' },
  )
  if (error) return 'Error guardando la suscripción: ' + error.message
  return '¡Listo! Recibirás los recordatorios en este dispositivo.'
}

/** Pide al servidor (Edge Function) un aviso de prueba de verdad; si no hay Supabase, lo muestra en local */
export async function notificacionPrueba(): Promise<string> {
  if (!supabase) {
    const reg = await navigator.serviceWorker.ready
    await reg.showNotification('Mis notas ASIR', { body: 'Así se verán los recordatorios 👍', icon: '/icon-192.png' })
    return 'Notificación local mostrada.'
  }
  const { data, error } = await supabase.functions.invoke('enviar-avisos', { body: { prueba: true } })
  if (error) return 'Error: ' + error.message
  if (!data.dispositivos) return 'Aún no hay ningún dispositivo con recordatorios activados. Pulsa primero "Activar recordatorios".'
  return `Enviada a ${data.enviados} de ${data.dispositivos} dispositivo(s). Debería llegarte en unos segundos.`
}
