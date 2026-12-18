import { describe, it, expect } from 'vitest'
import { mediaAsignatura, mediaGeneral, paraAprobar } from './notas'
import type { Asignatura, Entrada } from './tipos'

const asig: Asignatura = { id: 'a', nombre: 'ISO', abreviatura: 'ISO', color: '#000', peso_examenes: 60, peso_tareas: 40, orden: 1 }
const e = (tipo: Entrada['tipo'], nota: number | null, asignatura_id = 'a', porcentaje: number | null = null): Entrada => ({
  id: Math.random().toString(), asignatura_id, tipo, titulo: '', notas: '', fecha_entrega: null,
  estado: nota === null ? 'pendiente' : 'corregida', nota, porcentaje, es_final: false, recordatorios: [],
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
})

describe('mediaGeneral', () => {
  it('promedia solo asignaturas con nota', () => {
    const b = { ...asig, id: 'b' }, c = { ...asig, id: 'c' }
    expect(mediaGeneral([asig, b, c], [e('examen', 4), e('examen', 8, 'b')])).toBe(6)
  })
})

describe('paraAprobar', () => {
  const final = (nota: number | null, porcentaje: number | null = null): Entrada => ({ ...e('examen', nota, 'a', porcentaje), es_final: true })

  it('tiene en cuenta tareas, parciales y el % del final', () => {
    // tareas 5 (40 %), parcial 4 (20 %), final x (40 %) → 2 + 0.8 + 0.4x = 5 → x = 5.5
    const es = [e('tarea', 5), e('examen', 4, 'a', 20), final(null, 40)]
    expect(paraAprobar(asig, es)).toMatchObject({ tipo: 'falta', necesaria: 5.5, peso: 40, tareas: 1, parciales: 1, sinNota: 0 })
    expect(mediaAsignatura(asig, [es[0], es[1], final(5.5, 40)]).media).toBeCloseTo(5)
  })
  it('lo que no tiene nota cuenta como la media que se lleva', () => {
    const es = [e('tarea', 8), e('tarea', null), e('examen', 4, 'a', 20), e('examen', null, 'a', 20), final(null, 20)]
    // 8*0.4 + 4*0.2 + 4*0.2 + x*0.2 = 5 → x = 1
    expect(paraAprobar(asig, es)).toMatchObject({ necesaria: 1, sinNota: 2 })
  })
  it('si el final no está apuntado, se queda con lo que sobra', () => {
    // tareas 6 (40 %), parcial 3 (20 %), final 40 % → 2.4 + 0.6 + 0.4x = 5 → x = 5
    expect(paraAprobar(asig, [e('tarea', 6), e('examen', 3, 'a', 20)])).toMatchObject({ necesaria: 5, peso: 40 })
  })
  it('redondea hacia arriba para que de verdad se apruebe', () => {
    const r = paraAprobar(asig, [e('tarea', 5.5), e('examen', 4.1, 'a', 25), final(null, 35)])
    if (r.tipo !== 'falta') throw new Error(r.tipo)
    expect(mediaAsignatura(asig, [e('tarea', 5.5), e('examen', 4.1, 'a', 25), final(r.necesaria, 35)]).media).toBeGreaterThanOrEqual(5)
  })
  it('dice hasta dónde se llega si no da ni con un 10', () => {
    // 1*0.4 + 1*0.4 + 10*0.2 = 2.8
    const r = paraAprobar(asig, [e('tarea', 1), e('examen', 1, 'a', 40), final(null, 20)])
    if (r.tipo !== 'falta') throw new Error(r.tipo)
    expect(r.necesaria).toBeGreaterThan(10)
    expect(r.maxima).toBeCloseTo(2.8)
  })
  it('casos sin cálculo', () => {
    expect(paraAprobar(asig, []).tipo).toBe('sin-notas')
    expect(paraAprobar(asig, [e('examen', 4, 'a', 60)]).tipo).toBe('sin-final')
    expect(paraAprobar(asig, [e('tarea', 5), final(6)])).toEqual({ tipo: 'hecho', aprobada: true })
  })
})
