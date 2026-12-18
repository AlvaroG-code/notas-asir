import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { estaAbierta, fmt, mediaAsignatura, notaNecesaria, porFecha } from '../lib/notas'
import { EntradaFila, Subrayado } from '../components/EntradaFila'
import { EntradaForm, nuevaEntrada } from '../components/EntradaForm'
import { NotaBoli } from '../components/NotaBoli'
import type { Asignatura as TAsignatura, Entrada, Tipo } from '../lib/tipos'

/** La media escrita como una cuenta: exámenes × peso + tareas × peso = media */
function Cuenta({ a, entradas }: { a: TAsignatura; entradas: Entrada[] }) {
  const m = mediaAsignatura(a, entradas)
  if (m.media === null) return <p className="sub">Cuando pongas la primera nota, aquí verás la cuenta de tu media.</p>
  const partes = [
    { nombre: 'Exámenes', media: m.mediaExamenes, peso: a.peso_examenes },
    { nombre: 'Tareas', media: m.mediaTareas, peso: a.peso_tareas },
  ].filter(p => p.media !== null && p.peso > 0)
  return (
    <div className="suma">
      {partes.length === 2
        ? partes.map((p, i) => (
          <span key={p.nombre} className="sumando">{i > 0 && <i>+</i>}
            <span>{fmt(p.media)} × {(p.peso / 100).toLocaleString('es-ES')}<small>{p.nombre}</small></span>
          </span>
        ))
        : <span>{fmt(partes[0].media)}<small>
            {m.aproximada ? `Solo ${partes[0].nombre.toLowerCase()}, faltan ${m.mediaExamenes === null ? 'exámenes' : 'tareas'}` : partes[0].nombre}
          </small></span>}
      <span className="sumando"><i>=</i><NotaBoli valor={m.media} /></span>
    </div>
  )
}

export function Asignatura() {
  const { id } = useParams()
  const { asignaturas, entradas } = useStore()
  const [pestana, setPestana] = useState<Tipo | 'todo'>('todo')
  const [objetivo, setObjetivo] = useState(5)
  const [editando, setEditando] = useState<Entrada | null>(null)

  const a = asignaturas.find(x => x.id === id)
  if (!a) return <p className="vacio">No encuentro esa asignatura. <Link to="/asignaturas" className="enlace">Ver todas</Link></p>

  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const necesito = notaNecesaria(a, entradas, objetivo)
  const lista = propias.filter(e => pestana === 'todo' || e.tipo === pestana).sort(porFecha)
  const porHacer = lista.filter(estaAbierta)
  const entregado = lista.filter(e => !estaAbierta(e)).reverse()

  const bloque = (titulo: string, cosas: Entrada[], vacio: string) => (
    <section>
      <h2>{titulo}</h2>
      {cosas.length ? <ul className="lista">{cosas.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} mostrarAsignatura={false} />)}</ul>
        : <p className="vacio">{vacio}</p>}
    </section>
  )

  return (
    <>
      <Link to="/asignaturas" className="volver">Todas las asignaturas</Link>
      <header className="cabecera"><h1><Subrayado a={a}>{a.nombre}</Subrayado></h1></header>

      <div className="cuenta">
        <Cuenta a={a} entradas={entradas} />
        {necesito !== null && (
          <p className="meta">Para sacar un{' '}
            <select value={objetivo} aria-label="Nota que quieres" onChange={e => setObjetivo(Number(e.target.value))}>
              {[5, 6, 7, 8, 9, 10].map(n => <option key={n}>{n}</option>)}
            </select>{' '}necesitas<br />en el próximo examen:{' '}
            <strong>{necesito <= 0 ? 'Ya lo tienes' : necesito > 10 ? 'Más de un 10' : fmt(necesito)}</strong>
          </p>
        )}
      </div>

      <div className="segmentado pestanas">
        {([['todo', 'Todo'], ['tarea', 'Tareas'], ['examen', 'Exámenes']] as const).map(([v, t]) => (
          <button key={v} className={pestana === v ? 'activo' : ''} aria-pressed={pestana === v} onClick={() => setPestana(v)}>
            {t} ({propias.filter(e => v === 'todo' || e.tipo === v).length})
          </button>
        ))}
      </div>

      {bloque('Por hacer', porHacer, 'Nada pendiente. Pulsa + para añadir algo.')}
      {bloque('Entregado', entregado, 'Todavía no has entregado nada.')}

      <button className="fab" aria-label="Añadir tarea o examen"
        onClick={() => setEditando(nuevaEntrada(a.id, pestana === 'examen' ? 'examen' : 'tarea'))}>+</button>
      {editando && <EntradaForm inicial={editando} onCerrar={() => setEditando(null)} />}
    </>
  )
}
