// Capa de datos: usa Supabase si está configurado; si no, guarda en el navegador (modo local).
import { supabase } from './supabase'
import { ASIGNATURAS_INICIALES, type Asignatura, type Entrada } from './tipos'

export interface Copia { asignaturas: Asignatura[]; entradas: Entrada[] }

const LS = 'notas-asir:datos'
const uid = () => crypto.randomUUID()

const numero = (v: unknown) => (v === null || v === undefined ? null : Number(v))
/** Supabase devuelve los decimales como texto, y los datos antiguos no tienen porcentaje ni es_final */
const limpiar = (e: Entrada): Entrada => ({ ...e, nota: numero(e.nota), porcentaje: numero(e.porcentaje), es_final: !!e.es_final })

function leerLocal(): Copia {
  const raw = localStorage.getItem(LS)
  if (raw) {
    const c = JSON.parse(raw) as Copia
    return { ...c, entradas: c.entradas.map(limpiar) }
  }
  const inicial = { asignaturas: ASIGNATURAS_INICIALES.map(a => ({ ...a, id: uid() })), entradas: [] }
  localStorage.setItem(LS, JSON.stringify(inicial))
  return inicial
}
const guardarLocal = (c: Copia) => localStorage.setItem(LS, JSON.stringify(c))

function ok<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error
  return data
}

// Si ya hay una carga en marcha, reutilizamos esa (evita crear las asignaturas dos veces)
let cargaEnCurso: Promise<Copia> | null = null
export function cargarTodo(): Promise<Copia> {
  cargaEnCurso ??= cargarDeVerdad().finally(() => { cargaEnCurso = null })
  return cargaEnCurso
}

async function cargarDeVerdad(): Promise<Copia> {
  if (!supabase) return leerLocal()
  let asignaturas = ok(await supabase.from('asignaturas').select('*').order('orden')) as Asignatura[]
  if (asignaturas.length === 0) {
    asignaturas = ok(await supabase.from('asignaturas').insert(ASIGNATURAS_INICIALES).select('*').order('orden')) as Asignatura[]
  }
  const entradas = ok(await supabase.from('entradas').select('*').order('fecha_entrega', { nullsFirst: false })) as Entrada[]
  return { asignaturas, entradas: entradas.map(limpiar) }
}

export async function guardarEntrada(e: Entrada): Promise<void> {
  if (!supabase) {
    const c = leerLocal()
    const i = c.entradas.findIndex(x => x.id === e.id)
    if (i >= 0) c.entradas[i] = e; else c.entradas.push({ ...e, creada_en: new Date().toISOString() })
    return guardarLocal(c)
  }
  const { creada_en: _omit, ...fila } = e
  ok(await supabase.from('entradas').upsert(fila))
}

export async function borrarEntrada(id: string): Promise<void> {
  if (!supabase) {
    const c = leerLocal()
    c.entradas = c.entradas.filter(x => x.id !== id)
    return guardarLocal(c)
  }
  ok(await supabase.from('entradas').delete().eq('id', id))
}

export async function guardarAsignatura(a: Asignatura): Promise<void> {
  if (!supabase) {
    const c = leerLocal()
    const i = c.asignaturas.findIndex(x => x.id === a.id)
    if (i >= 0) c.asignaturas[i] = a; else c.asignaturas.push(a)
    return guardarLocal(c)
  }
  ok(await supabase.from('asignaturas').upsert(a))
}

export async function borrarAsignatura(id: string): Promise<void> {
  if (!supabase) {
    const c = leerLocal()
    c.asignaturas = c.asignaturas.filter(x => x.id !== id)
    c.entradas = c.entradas.filter(x => x.asignatura_id !== id)
    return guardarLocal(c)
  }
  ok(await supabase.from('asignaturas').delete().eq('id', id))
}

/** Importa una copia JSON (sustituye lo que hay coincidiendo por id). */
export async function importar(c: Copia): Promise<void> {
  for (const a of c.asignaturas) await guardarAsignatura(a)
  for (const e of c.entradas) await guardarEntrada(e)
}

export const nuevoId = uid
