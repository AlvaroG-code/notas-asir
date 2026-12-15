import { useStore } from '../lib/store'
import { diasHasta, textoFecha } from '../lib/fechas'
import type { Entrada } from '../lib/tipos'
import { ChipEstado, siguienteEstado } from './ChipEstado'
import { fmt } from '../lib/notas'

export function EntradaFila({ e, onAbrir, mostrarAsignatura = true }:
  { e: Entrada; onAbrir: (e: Entrada) => void; mostrarAsignatura?: boolean }) {
  const { asignaturas, guardarEntrada } = useStore()
  const a = asignaturas.find(x => x.id === e.asignatura_id)
  const dias = diasHasta(e.fecha_entrega)
  const abierta = e.estado === 'pendiente' || e.estado === 'en_progreso'
  const atrasada = abierta && dias !== null && new Date(e.fecha_entrega!) < new Date()
  const urgente = abierta && !atrasada && dias !== null && dias <= 1

  return (
    <li className="fila" style={{ ['--c' as string]: a?.color }}>
      <button className="fila-cuerpo" onClick={() => onAbrir(e)}>
        <span className="fila-titulo">
          {e.tipo === 'examen' && <span className="etq-examen">Examen</span>}
          {e.titulo}
        </span>
        <span className="fila-meta">
          {mostrarAsignatura && a && <span className="pill" style={{ background: a.color }}>{a.abreviatura}</span>}
          <span className={atrasada ? 'rojo' : urgente ? 'naranja' : ''}>
            {atrasada ? '⚠ ' : ''}{textoFecha(e.fecha_entrega)}
          </span>
        </span>
      </button>
      <div className="fila-dcha">
        {e.nota !== null && <span className={`nota ${e.nota < 5 ? 'susp' : ''}`}>{fmt(e.nota)}</span>}
        <ChipEstado estado={e.estado} onClick={() => guardarEntrada({ ...e, estado: siguienteEstado(e.estado) })} />
      </div>
    </li>
  )
}
