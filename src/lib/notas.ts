import type { Asignatura, Entrada } from './tipos'

export interface MediaAsignatura {
  media: number | null
  mediaExamenes: number | null
  mediaTareas: number | null
  /** true si falta alguna categoría con peso y la media se ha calculado solo con la otra */
  aproximada: boolean
}

const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const notasDe = (es: Entrada[], tipo: Entrada['tipo']) =>
  es.filter(e => e.tipo === tipo && e.nota !== null).map(e => e.nota as number)

export function mediaAsignatura(a: Asignatura, entradas: Entrada[]): MediaAsignatura {
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const mediaExamenes = promedio(notasDe(propias, 'examen'))
  const mediaTareas = promedio(notasDe(propias, 'tarea'))

  let suma = 0, pesos = 0
  if (mediaExamenes !== null) { suma += mediaExamenes * a.peso_examenes; pesos += a.peso_examenes }
  if (mediaTareas !== null) { suma += mediaTareas * a.peso_tareas; pesos += a.peso_tareas }

  const faltaEx = mediaExamenes === null && a.peso_examenes > 0
  const faltaTa = mediaTareas === null && a.peso_tareas > 0
  const media = pesos > 0 ? suma / pesos : null
  return { media, mediaExamenes, mediaTareas, aproximada: media !== null && (faltaEx || faltaTa) }
}

export function mediaGeneral(asignaturas: Asignatura[], entradas: Entrada[]): number | null {
  return promedio(
    asignaturas.map(a => mediaAsignatura(a, entradas).media).filter((m): m is number => m !== null),
  )
}

/**
 * Nota que hace falta en el PRÓXIMO examen para que la media de la asignatura llegue a `objetivo`.
 * Devuelve null si no se puede calcular (no hay peso de exámenes).
 */
export function notaNecesaria(a: Asignatura, entradas: Entrada[], objetivo = 5): number | null {
  if (a.peso_examenes <= 0) return null
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const ex = notasDe(propias, 'examen')
  const mediaTa = promedio(notasDe(propias, 'tarea'))
  const wE = a.peso_examenes
  const wT = mediaTa !== null ? a.peso_tareas : 0
  // objetivo = (wE * (sumEx + x)/(n+1) + wT * mediaTa) / (wE + wT)  → despejamos x
  const n = ex.length
  const sumEx = ex.reduce((s, v) => s + v, 0)
  const x = ((objetivo * (wE + wT) - wT * (mediaTa ?? 0)) * (n + 1)) / wE - sumEx
  return Math.round(x * 100) / 100
}

export const fmt = (n: number | null) => (n === null ? '—' : n.toFixed(2).replace('.', ','))

export const estaAbierta = (e: Entrada) => e.estado === 'pendiente' || e.estado === 'en_progreso'
export const estaAtrasada = (e: Entrada) =>
  estaAbierta(e) && e.fecha_entrega !== null && new Date(e.fecha_entrega) < new Date()
/** Para ordenar por fecha; lo que no tiene fecha va al final */
export const porFecha = (a: Entrada, b: Entrada) => (a.fecha_entrega ?? '9').localeCompare(b.fecha_entrega ?? '9')
