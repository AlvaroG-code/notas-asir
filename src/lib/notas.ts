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

/**
 * Nota que hace falta en el PRÓXIMO examen para que la media de la asignatura llegue a `objetivo`.
 * Usa el % del próximo examen apuntado; si no hay ninguno, supone uno nuevo sin %.
 * Devuelve null si no se puede calcular (los exámenes no pesan o ese examen no vale nada).
 */
export function notaNecesaria(a: Asignatura, entradas: Entrada[], objetivo = 5): number | null {
  const wE = a.peso_examenes
  if (wE <= 0) return null
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const apuntado = propias.filter(e => e.tipo === 'examen' && e.nota === null && estaAbierta(e)).sort(porFecha)[0]
  const proximo: Entrada = apuntado ?? {
    id: 'proximo', asignatura_id: a.id, tipo: 'examen', titulo: '', notas: '', fecha_entrega: null,
    estado: 'pendiente', nota: null, porcentaje: null, recordatorios: [],
  }
  const examenes = conPeso(a, apuntado ? propias : [...propias, proximo], 'examen')
  const p = examenes.find(x => x.e === proximo)!.peso
  if (p <= 0) return null
  const hechos = examenes.filter(x => x.e.nota !== null)
  const pesoHechos = hechos.reduce((s, x) => s + x.peso, 0)
  const puntos = hechos.reduce((s, x) => s + x.peso * (x.e.nota as number), 0)

  const mediaTa = mediaTipo(a, propias, 'tarea')
  const wT = mediaTa !== null ? a.peso_tareas : 0
  // objetivo = (wE * (puntos + p*x)/(pesoHechos + p) + wT * mediaTa) / (wE + wT)  → despejamos x
  const mediaEx = (objetivo * (wE + wT) - wT * (mediaTa ?? 0)) / wE
  const x = (mediaEx * (pesoHechos + p) - puntos) / p
  return Math.round(x * 100) / 100
}

export const fmt = (n: number | null) => (n === null ? '—' : n.toFixed(2).replace('.', ','))

export const fmtPct = (n: number) => `${n.toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`

export const estaAbierta = (e: Entrada) => e.estado === 'pendiente' || e.estado === 'en_progreso'
export const estaAtrasada = (e: Entrada) =>
  estaAbierta(e) && e.fecha_entrega !== null && new Date(e.fecha_entrega) < new Date()
/** Para ordenar por fecha; lo que no tiene fecha va al final */
export const porFecha = (a: Entrada, b: Entrada) => (a.fecha_entrega ?? '9').localeCompare(b.fecha_entrega ?? '9')
