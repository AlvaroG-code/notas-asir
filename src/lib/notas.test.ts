import { describe, it, expect } from 'vitest'
import { mediaAsignatura, mediaGeneral, notaNecesaria } from './notas'
import type { Asignatura, Entrada } from './tipos'

const asig: Asignatura = { id: 'a', nombre: 'ISO', abreviatura: 'ISO', color: '#000', peso_examenes: 60, peso_tareas: 40, orden: 1 }
const e = (tipo: Entrada['tipo'], nota: number | null, asignatura_id = 'a', porcentaje: number | null = null): Entrada => ({
  id: Math.random().toString(), asignatura_id, tipo, titulo: '', notas: '', fecha_entrega: null,
  estado: nota === null ? 'pendiente' : 'corregida', nota, porcentaje, recordatorios: [],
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

describe('porcentajes', () => {
  it('si todo tiene %, la nota final es la suma de cada nota por su %', () => {
    const r = mediaAsignatura(asig, [e('examen', 5, 'a', 40), e('examen', 8, 'a', 20), e('tarea', 10, 'a', 30), e('tarea', 6, 'a', 10)])
    expect(r.media).toBeCloseTo(5 * 0.4 + 8 * 0.2 + 10 * 0.3 + 6 * 0.1) // 7.2
  })
  it('lo que no tiene % se reparte lo que queda de su categoría', () => {
    // 60 de exámenes: 40 puesto a mano, quedan 10 y 10
    const r = mediaAsignatura(asig, [e('examen', 5, 'a', 40), e('examen', 8), e('examen', 10)])
    expect(r.mediaExamenes).toBeCloseTo((5 * 40 + 8 * 10 + 10 * 10) / 60)
  })
  it('un 0 % no cuenta', () => {
    expect(mediaAsignatura(asig, [e('tarea', 2, 'a', 0), e('tarea', 8)]).mediaTareas).toBe(8)
    expect(mediaAsignatura(asig, [e('tarea', 2, 'a', 0)]).mediaTareas).toBeNull()
  })
  it('la nota necesaria usa el % del próximo examen', () => {
    // exámenes: 4 (20 %) y x (40 %); tareas: 5 → 20*4 + 40*x = 300 → x = 5.5
    const es = [e('examen', 4, 'a', 20), e('examen', null, 'a', 40), e('tarea', 5)]
    expect(notaNecesaria(asig, es)).toBe(5.5)
    const conNota = [es[0], { ...es[1], nota: 5.5 }, es[2]]
    expect(mediaAsignatura(asig, conNota).media).toBeCloseTo(5)
  })
  it('si ya está todo repartido no hay próximo examen que calcular', () => {
    expect(notaNecesaria(asig, [e('examen', 4, 'a', 60)])).toBeNull()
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
