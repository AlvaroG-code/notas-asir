export type Tipo = 'tarea' | 'examen'
export type Estado = 'pendiente' | 'en_progreso' | 'entregada' | 'corregida'

export interface Asignatura {
  id: string
  nombre: string
  abreviatura: string
  color: string
  peso_examenes: number
  peso_tareas: number
  orden: number
}

export interface Entrada {
  id: string
  asignatura_id: string
  tipo: Tipo
  titulo: string
  notas: string
  fecha_entrega: string | null // ISO
  estado: Estado
  nota: number | null
  /** % de la nota final de la asignatura. null = se reparte a partes iguales lo que quede */
  porcentaje: number | null
  /** Solo en exámenes: true si es el examen final, false si es un parcial */
  es_final: boolean
  recordatorios: number[]
  creada_en?: string
}

export const ESTADOS: { valor: Estado; texto: string }[] = [
  { valor: 'pendiente', texto: 'Pendiente' },
  { valor: 'en_progreso', texto: 'En progreso' },
  { valor: 'entregada', texto: 'Entregada' },
  { valor: 'corregida', texto: 'Corregida' },
]

export const ASIGNATURAS_INICIALES: Omit<Asignatura, 'id'>[] = [
  { nombre: 'Planificación y Administración de Redes', abreviatura: 'PAR', color: '#2563eb', peso_examenes: 60, peso_tareas: 40, orden: 1 },
  { nombre: 'Gestión de Bases de Datos', abreviatura: 'GBD', color: '#16a34a', peso_examenes: 60, peso_tareas: 40, orden: 2 },
  { nombre: 'Implantación de Sistemas Operativos', abreviatura: 'ISO', color: '#9333ea', peso_examenes: 60, peso_tareas: 40, orden: 3 },
  { nombre: 'Fundamentos de Hardware', abreviatura: 'FHW', color: '#ea580c', peso_examenes: 60, peso_tareas: 40, orden: 4 },
  { nombre: 'Lenguajes de Marcas y SGI', abreviatura: 'LMSGI', color: '#db2777', peso_examenes: 60, peso_tareas: 40, orden: 5 },
  { nombre: 'Sostenibilidad y Digitalización', abreviatura: 'SyD', color: '#0d9488', peso_examenes: 60, peso_tareas: 40, orden: 6 },
]
