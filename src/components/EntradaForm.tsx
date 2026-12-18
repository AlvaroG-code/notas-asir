import { useState, type FormEvent } from 'react'
import { useStore } from '../lib/store'
import { ESTADOS, type Entrada } from '../lib/tipos'
import { aInputLocal, deInputLocal } from '../lib/fechas'
import { nuevoId } from '../lib/datos'
import { fmtPct, repartido } from '../lib/notas'

const AVISOS = [
  { min: 10080, texto: '1 semana' },
  { min: 4320, texto: '3 días' },
  { min: 1440, texto: '1 día' },
  { min: 120, texto: '2 horas' },
  { min: 60, texto: '1 hora' },
]

export function recordatoriosPorDefecto(): number[] {
  return JSON.parse(localStorage.getItem('notas-asir:avisos') ?? '[1440,120]')
}

export function nuevaEntrada(asignatura_id: string, tipo: Entrada['tipo'] = 'tarea'): Entrada {
  return {
    id: nuevoId(), asignatura_id, tipo, titulo: '', notas: '', fecha_entrega: null,
    estado: 'pendiente', nota: null, porcentaje: null, es_final: false, recordatorios: recordatoriosPorDefecto(),
  }
}

export function EntradaForm({ inicial, onCerrar }: { inicial: Entrada; onCerrar: () => void }) {
  const { asignaturas, entradas, guardarEntrada, borrarEntrada } = useStore()
  const [e, setE] = useState(inicial)
  const existe = entradas.some(x => x.id === inicial.id)
  const asignatura = asignaturas.find(a => a.id === e.asignatura_id)
  const plural = e.tipo === 'examen' ? 'exámenes' : 'tareas'
  const tope = (e.tipo === 'examen' ? asignatura?.peso_examenes : asignatura?.peso_tareas) ?? 0
  const suma = repartido([...entradas.filter(x => x.asignatura_id === e.asignatura_id && x.id !== e.id), e], e.tipo)
  const set = <K extends keyof Entrada>(k: K, v: Entrada[K]) => setE(x => ({ ...x, [k]: v }))

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!e.titulo.trim()) return
    // Si se pone nota y aún está pendiente, la damos por corregida
    const estado = e.nota !== null && (e.estado === 'pendiente' || e.estado === 'en_progreso') ? 'corregida' : e.estado
    await guardarEntrada({ ...e, titulo: e.titulo.trim(), estado })
    onCerrar()
  }

  return (
    <div className="modal-fondo" onClick={onCerrar} onKeyDown={ev => ev.key === 'Escape' && onCerrar()}>
      <form className="modal" role="dialog" aria-modal="true" onClick={ev => ev.stopPropagation()} onSubmit={enviar}>
        <h2>{existe ? 'Editar' : e.tipo === 'examen' ? 'Nuevo' : 'Nueva'} {e.tipo === 'tarea' ? 'tarea' : e.es_final ? 'examen final' : 'examen parcial'}</h2>

        <div className="segmentado">
          {([['Tarea', 'tarea', false], ['Parcial', 'examen', false], ['Examen final', 'examen', true]] as const).map(([texto, tipo, es_final]) => (
            <button type="button" key={texto} className={e.tipo === tipo && e.es_final === es_final ? 'activo' : ''}
              onClick={() => setE(x => ({ ...x, tipo, es_final }))}>{texto}</button>
          ))}
        </div>

        <label>Título
          <input autoFocus value={e.titulo} onChange={ev => set('titulo', ev.target.value)} placeholder="Ej: Práctica 3 VLANs" required />
        </label>

        <div className="dos-col">
          <label>Asignatura
            <select value={e.asignatura_id} onChange={ev => set('asignatura_id', ev.target.value)}>
              {asignaturas.map(a => <option key={a.id} value={a.id}>{a.abreviatura}: {a.nombre}</option>)}
            </select>
          </label>
          <label>Fecha y hora
            <input type="datetime-local" value={aInputLocal(e.fecha_entrega)}
              onChange={ev => set('fecha_entrega', deInputLocal(ev.target.value))} />
          </label>
        </div>

        <label>Estado</label>
        <div className="segmentado estados">
          {ESTADOS.map(s => (
            <button type="button" key={s.valor} className={e.estado === s.valor ? 'activo' : ''}
              onClick={() => set('estado', s.valor)}>{s.texto}</button>
          ))}
        </div>

        <div className="dos-col">
          <label>Nota (0–10)
            <input type="number" inputMode="decimal" min={0} max={10} step={0.01}
              value={e.nota ?? ''} placeholder="Sin nota todavía"
              onChange={ev => set('nota', ev.target.value === '' ? null : Math.min(10, Math.max(0, Number(ev.target.value))))} />
          </label>
          <label>Cuánto vale (% de la nota final)
            <input type="number" inputMode="decimal" min={0} max={100} step={0.01}
              value={e.porcentaje ?? ''} placeholder="A partes iguales" aria-describedby="ayuda-pct"
              onChange={ev => set('porcentaje', ev.target.value === '' ? null : Math.min(100, Math.max(0, Number(ev.target.value))))} />
          </label>
        </div>
        <p id="ayuda-pct" className={suma > tope ? 'aviso-peq' : 'sub'}>
          {suma > tope
            ? `Te pasas: en ${asignatura?.abreviatura} has repartido ${fmtPct(suma)} en ${plural} y en Ajustes valen ${fmtPct(tope)}.`
            : `En ${asignatura?.abreviatura} has repartido ${fmtPct(suma)} de ${fmtPct(tope)} en ${plural}. Si lo dejas vacío, se reparte lo que quede a partes iguales.`}
        </p>

        <label>Avisarme antes</label>
        <div className="avisos">
          {AVISOS.map(av => (
            <label key={av.min} className="check">
              <input type="checkbox" checked={e.recordatorios.includes(av.min)}
                onChange={ev => set('recordatorios', ev.target.checked
                  ? [...e.recordatorios, av.min].sort((a, b) => b - a)
                  : e.recordatorios.filter(m => m !== av.min))} />
              {av.texto}
            </label>
          ))}
        </div>

        <label>Apuntes
          <textarea rows={3} value={e.notas} onChange={ev => set('notas', ev.target.value)} placeholder="Enunciado, enlace a la tarea, lo que sea…" />
        </label>

        <div className="botones">
          {existe && (
            <button type="button" className="peligro" onClick={async () => {
              if (confirm(`¿Borrar "${e.titulo}"?`)) { await borrarEntrada(e.id); onCerrar() }
            }}>Borrar</button>
          )}
          <span className="hueco" />
          <button type="button" className="secundario" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="primario">Guardar</button>
        </div>
      </form>
    </div>
  )
}
