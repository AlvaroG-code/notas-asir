import type { ReactNode } from 'react'
import { useStore } from '../lib/store'
import { textoFecha } from '../lib/fechas'
import { estaAbierta, estaAtrasada, fmtPct } from '../lib/notas'
import { ESTADOS, type Asignatura, type Entrada } from '../lib/tipos'
import { Casilla } from './Casilla'
import { NotaBoli } from './NotaBoli'

/** Abreviatura marcada con subrayador del color de la asignatura */
export function Subrayado({ a, children }: { a: Asignatura; children?: ReactNode }) {
  return <span className="fl" style={{ ['--c' as string]: a.color }}>{children ?? a.abreviatura}</span>
}

/** Casilla + título. Tocar el título abre la ficha para editar. */
export function Cosa({ e, onAbrir, mostrarAsignatura = true, detalle }:
  { e: Entrada; onAbrir: (e: Entrada) => void; mostrarAsignatura?: boolean; detalle?: string }) {
  const { asignaturas } = useStore()
  const a = asignaturas.find(x => x.id === e.asignatura_id)
  return (
    <div className="cosa">
      <Casilla e={e} />
      <button type="button" className="cosa-txt" onClick={() => onAbrir(e)}>
        {e.titulo}
        <small><span className={`tipo ${e.tipo}`}>{e.tipo === 'tarea' ? 'Tarea' : e.es_final ? 'Examen final' : 'Parcial'}</span>{mostrarAsignatura && a && <Subrayado a={a} />}{detalle && <span>{detalle}</span>}</small>
      </button>
    </div>
  )
}

export function EntradaFila({ e, onAbrir, mostrarAsignatura = true, marcada = false }:
  { e: Entrada; onAbrir: (e: Entrada) => void; mostrarAsignatura?: boolean; marcada?: boolean }) {
  const atrasada = estaAtrasada(e)
  const estado = ESTADOS.find(s => s.valor === e.estado)?.texto ?? ''
  const detalle = e.porcentaje === null ? estado : `${estado}, vale ${fmtPct(e.porcentaje)}`
  return (
    <li id={`entrada-${e.id}`} className={marcada ? `${e.tipo} marcada` : e.tipo}>
      <Cosa e={e} onAbrir={onAbrir} mostrarAsignatura={mostrarAsignatura} detalle={detalle} />
      {e.nota !== null && !estaAbierta(e) ? <NotaBoli valor={e.nota} />
        : <span className={`fecha ${atrasada ? 'mal' : ''}`}>{atrasada && 'Atrasada, '}{textoFecha(e.fecha_entrega)}</span>}
    </li>
  )
}
