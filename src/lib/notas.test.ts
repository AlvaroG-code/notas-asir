import { describe, it, expect } from 'vitest'
import { mediaAsignatura, mediaGeneral, notaNecesaria } from './notas'
import type { Asignatura, Entrada } from './tipos'

const asig: Asignatura = { id: 'a', nombre: 'ISO', abreviatura: 'ISO', color: '#000', peso_examenes: 60, peso_tareas: 40, orden: 1 }
const e = (tipo: Entrada['tipo'], nota: number | null, asignatura_id = 'a'): Entrada => ({
  id: Math.random().toString(), asignatura_id, tipo, titulo: '', notas: '', fecha_entrega: null,
  estado: 'corregida', nota, recordatorios: [],
})

describe('mediaAsignatura', () => {
  it('aplica los pesos', () => {
    const r = mediaAsignatura(asig, [e('examen', 6), e('examen', 8), e('tarea', 10)])
    expect(r.media).toBeCloseTo(7 * 0.6 + 10 * 0.4) // 8.2
    expect(r.aproximada).toBe(false)
  })
  it('si faltan tareas usa solo exámenes y marca aproximada', () => {
    const r = mediaAsignatura(asig, [e('examen', 7)])
    expect(r.media).toBe(7)
    expect(r.aproximada).toBe(true)
  })
  it('ignora entradas sin nota y de otras asignaturas', () => {
    const r = mediaAsignatura(asig, [e('examen', null), e('tarea', 3, 'b')])
    expect(r.media).toBeNull()
  })
})

describe('mediaGeneral', () => {
  it('promedia solo asignaturas con nota', () => {
    const b = { ...asig, id: 'b' }, c = { ...asig, id: 'c' }
    expect(mediaGeneral([asig, b, c], [e('examen', 4), e('examen', 8, 'b')])).toBe(6)
  })
})

describe('notaNecesaria', () => {
  it('calcula lo que falta para el 5', () => {
    // exámenes: 4 ; tareas: 5  → (0.6*(4+x)/2 + 0.4*5) = 5 → x = 6
    expect(notaNecesaria(asig, [e('examen', 4), e('tarea', 5)])).toBe(6)
  })
  it('sin notas previas necesitas el objetivo', () => {
    expect(notaNecesaria(asig, [])).toBe(5)
  })
})
