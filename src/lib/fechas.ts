const DIA = 86_400_000

export function inicioDia(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }

export function textoFecha(iso: string | null): string {
  if (!iso) return 'Sin fecha'
  const d = new Date(iso)
  const dias = Math.round((inicioDia(d).getTime() - inicioDia(new Date()).getTime()) / DIA)
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  if (dias === 0) return `Hoy ${hora}`
  if (dias === 1) return `Mañana ${hora}`
  if (dias === -1) return `Ayer ${hora}`
  if (dias > 1 && dias < 7) return `${d.toLocaleDateString('es-ES', { weekday: 'long' })} ${hora}`
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ` ${hora}`
}

export function diasHasta(iso: string | null): number | null {
  if (!iso) return null
  return Math.round((inicioDia(new Date(iso)).getTime() - inicioDia(new Date()).getTime()) / DIA)
}

/** ISO → valor para <input type="datetime-local"> */
export function aInputLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export const deInputLocal = (v: string) => (v ? new Date(v).toISOString() : null)
