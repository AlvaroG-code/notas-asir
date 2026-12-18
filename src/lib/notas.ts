import type { Asignatura, Entrada } from './tipos'

export interface MediaAsignatura {
  media: number | null
  mediaExamenes: number | null
  mediaTareas: number | null
  /** true si falta alguna categoría con peso y la media se ha calculado solo con la otra */
  aproximada: boolean
}

const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const pesoDe = (a: Asignatura, tipo: Entrada['tipo']) => (tipo === 'examen' ? a.peso_examenes : a.peso_tareas)

/** Suma de los % puestos a mano en los exámenes o en las tareas */
export const repartido = (es: Entrada[], tipo: Entrada['tipo']) =>
  es.filter(e => e.tipo === tipo).reduce((s, e) => s + (e.porcentaje ?? 0), 0)

/**
 * Cuánto vale cada examen (o tarea) en la nota final. Lo que no tiene % se reparte
 * a partes iguales lo que quede libre del peso de su categoría.
 */
function conPeso(a: Asignatura, propias: Entrada[], tipo: Entrada['tipo']) {
  const es = propias.filter(e => e.tipo === tipo)
  const sinPorcentaje = es.filter(e => e.porcentaje === null).length
  const libre = Math.max(0, pesoDe(a, tipo) - repartido(es, tipo))
  return es.map(e => ({ e, peso: e.porcentaje ?? libre / sinPorcentaje }))
}

function mediaTipo(a: Asignatura, propias: Entrada[], tipo: Entrada['tipo']): number | null {
  const conNota = conPeso(a, propias, tipo).filter(x => x.e.nota !== null)
  const total = conNota.reduce((s, x) => s + x.peso, 0)
  if (total > 0) return conNota.reduce((s, x) => s + x.peso * (x.e.nota as number), 0) / total
  // Nada de lo corregido tiene peso: usamos la media normal de lo que no lleva % puesto
  return promedio(conNota.filter(x => x.e.porcentaje === null).map(x => x.e.nota as number))
}

export function mediaAsignatura(a: Asignatura, entradas: Entrada[]): MediaAsignatura {
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const mediaExamenes = mediaTipo(a, propias, 'examen')
  const mediaTareas = mediaTipo(a, propias, 'tarea')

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

const APROBADO = 5

export type ParaAprobar =
  | { tipo: 'sin-notas' }
  /** Los exámenes no pesan, o los parciales ya se llevan todo el % */
  | { tipo: 'sin-final' }
  /** El final ya tiene nota */
  | { tipo: 'hecho'; aprobada: boolean }
  | {
    tipo: 'falta'
    /** Nota que hace falta en el final (≤ 0: ya está aprobada; > 10: no se llega) */
    necesaria: number
    /** Media con la que se quedaría sacando un 10 en el final */
    maxima: number
    /** % que vale el final en la nota de la asignatura */
    peso: number
    tareas: number
    parciales: number
    /** Tareas y parciales sin nota que cuentan como la media que se lleva */
    sinNota: number
    /** Categorías sin ninguna nota, que cuentan como un 5 */
    comoCinco: ('tareas' | 'parciales')[]
  }

/**
 * Mira todas las tareas y los parciales de la asignatura y dice qué nota hace falta en el examen final
 * para aprobar. Lo que aún no tiene nota cuenta como la media que se lleva en su categoría
 * (o como un 5 si todavía no hay ninguna). Si el final no está apuntado, supone uno sin %.
 */
export function paraAprobar(a: Asignatura, entradas: Entrada[]): ParaAprobar {
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const finales = propias.filter(e => e.tipo === 'examen' && e.es_final)
  const apuntado = finales.filter(e => e.nota === null).sort(porFecha)[0]
  const media = mediaAsignatura(a, entradas).media
  if (!apuntado && finales.length) return media === null ? { tipo: 'sin-final' } : { tipo: 'hecho', aprobada: media >= APROBADO }

  const resto = propias.filter(e => e !== apuntado)
  const conNota = resto.filter(e => e.nota !== null)
  if (!conNota.length) return { tipo: 'sin-notas' }

  const final: Entrada = apuntado ?? {
    id: 'final', asignatura_id: a.id, tipo: 'examen', titulo: '', notas: '', fecha_entrega: null,
    estado: 'pendiente', nota: null, porcentaje: null, es_final: true, recordatorios: [],
  }
  const examenes = conPeso(a, [...resto, final], 'examen')
  const peso = examenes.find(x => x.e === final)!.peso
  const wE = a.peso_examenes, wT = a.peso_tareas
  if (wE <= 0 || peso <= 0) return { tipo: 'sin-final' }

  const suma = (xs: typeof examenes) => xs.reduce((s, x) => s + x.peso, 0)
  const parciales = examenes.filter(x => x.e !== final)
  const corregidos = parciales.filter(x => x.e.nota !== null)
  const hayPa = suma(corregidos) > 0
  const mediaPa = hayPa
    ? corregidos.reduce((s, x) => s + x.peso * (x.e.nota as number), 0) / suma(corregidos) : APROBADO
  const notaTa = mediaTipo(a, resto, 'tarea')
  const mediaTa = notaTa ?? APROBADO
  const pesoPa = suma(parciales)

  // media = (wE * (pesoPa*mediaPa + peso*x)/(pesoPa + peso) + wT*mediaTa) / (wE + wT)  → despejamos x
  const mediaEx = (APROBADO * (wE + wT) - wT * mediaTa) / wE
  const x = (mediaEx * (pesoPa + peso) - pesoPa * mediaPa) / peso
  const maxima = (wE * (pesoPa * mediaPa + peso * 10) / (pesoPa + peso) + wT * mediaTa) / (wE + wT)
  return {
    tipo: 'falta', peso, maxima,
    necesaria: Math.ceil(x * 100 - 1e-6) / 100, // hacia arriba: con esa nota se aprueba seguro
    tareas: conNota.filter(e => e.tipo === 'tarea').length,
    parciales: conNota.filter(e => e.tipo === 'examen').length,
    sinNota: resto.filter(e => e.nota === null && (e.tipo === 'tarea' ? notaTa !== null : hayPa)).length,
    comoCinco: [...(notaTa === null && wT > 0 ? ['tareas' as const] : []), ...(!hayPa && pesoPa > 0 ? ['parciales' as const] : [])],
  }
}

export const fmt = (n: number | null) => (n === null ? '—' : n.toFixed(2).replace('.', ','))

export const fmtPct = (n: number) => `${n.toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`

export const estaAbierta = (e: Entrada) => e.estado === 'pendiente' || e.estado === 'en_progreso'
export const estaAtrasada = (e: Entrada) =>
  estaAbierta(e) && e.fecha_entrega !== null && new Date(e.fecha_entrega) < new Date()
/** Para ordenar por fecha; lo que no tiene fecha va al final */
export const porFecha = (a: Entrada, b: Entrada) => (a.fecha_entrega ?? '9').localeCompare(b.fecha_entrega ?? '9')
