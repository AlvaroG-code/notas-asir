import { useState } from 'react'
import { useStore } from '../lib/store'
import { estaAbierta, estaAtrasada, mediaGeneral, porFecha } from '../lib/notas'
import { diasHasta, horaCorta } from '../lib/fechas'
import { Boletin } from '../components/Boletin'
import { Cosa, EntradaFila } from '../components/EntradaFila'
import { EntradaForm, nuevaEntrada } from '../components/EntradaForm'
import { NotaBoli } from '../components/NotaBoli'
import type { Entrada } from '../lib/tipos'

export function Inicio() {
  const { asignaturas, entradas } = useStore()
  const [editando, setEditando] = useState<Entrada | null>(null)
  const hoy = new Date()

  const ordenadas = [...entradas].sort(porFecha)
  const atrasadas = ordenadas.filter(estaAtrasada)
  const semana = Array.from({ length: 7 }, (_, i) => ({
    dia: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i),
    cosas: ordenadas.filter(e => diasHasta(e.fecha_entrega) === i && !estaAtrasada(e)),
  }))
  const quedan = semana.flatMap(d => d.cosas).filter(estaAbierta).length
  const despues = ordenadas.filter(e => estaAbierta(e) && (diasHasta(e.fecha_entrega) ?? 7) >= 7)
  const esperando = ordenadas.filter(e => e.estado === 'entregada' && e.nota === null)
  const detalle = (e: Entrada) => [horaCorta(e.fecha_entrega), e.estado === 'en_progreso' ? 'En progreso' : ''].filter(Boolean).join(', ')

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>{quedan ? `Te ${quedan === 1 ? 'queda 1 entrega' : `quedan ${quedan} entregas`} en los próximos 7 días` : 'No tienes entregas en los próximos 7 días'}</h1>
          <p className="sub mayus">{hoy.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="general">Media general <NotaBoli valor={mediaGeneral(asignaturas, entradas)} grande /></div>
      </header>

      {atrasadas.length > 0 && (
        <section className="pasadas">
          <h2>Se te ha pasado la fecha</h2>
          {atrasadas.map(e => <Cosa key={e.id} e={e} onAbrir={setEditando}
            detalle={`Era para el ${new Date(e.fecha_entrega!).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`} />)}
        </section>
      )}

      <div className="agenda">
        {semana.map(({ dia, cosas }, i) => (
          <section key={i} className={`dia ${i ? '' : 'hoy'} ${cosas.length ? '' : 'vacia'}`}>
            <h3><span className="mayus">{i ? dia.toLocaleDateString('es-ES', { weekday: 'long' }) : 'Hoy'}</span><strong>{dia.getDate()}</strong></h3>
            {cosas.length > 0 && <ul>{cosas.map(e => <li key={e.id}><Cosa e={e} onAbrir={setEditando} detalle={detalle(e)} /></li>)}</ul>}
          </section>
        ))}
      </div>

      <h2>Tus notas</h2>
      <Boletin />

      {despues.length > 0 && (
        <section>
          <h2>Más adelante</h2>
          <ul className="lista">{despues.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} />)}</ul>
        </section>
      )}

      <section>
        <h2>Esperando nota</h2>
        {esperando.length ? <ul className="lista">{esperando.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} />)}</ul>
          : <p className="vacio">No hay nada esperando nota.</p>}
      </section>

      {asignaturas[0] && (
        <button className="fab" aria-label="Añadir tarea o examen" onClick={() => setEditando(nuevaEntrada(asignaturas[0].id))}>+</button>
      )}
      {editando && <EntradaForm inicial={editando} onCerrar={() => setEditando(null)} />}
    </>
  )
}
