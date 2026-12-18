import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { estaAbierta, fmt, fmtPct, mediaAsignatura, paraAprobar, porFecha } from '../lib/notas'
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

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/** Qué nota hace falta en el examen final, contando todas las tareas y los parciales */
function Aprobar({ a, entradas }: { a: TAsignatura; entradas: Entrada[] }) {
  const r = paraAprobar(a, entradas)
  if (r.tipo === 'sin-notas') return null
  if (r.tipo === 'hecho') return <p className="meta">Con el examen final hecho: <strong>{r.aprobada ? 'Aprobada' : 'Suspensa'}</strong></p>
  if (r.tipo === 'sin-final') {
    return <p className="meta sub">No queda % para un examen final. Si lo hay, apúntalo con lo que vale y revisa los demás porcentajes.</p>
  }
  const base = [
    r.tareas > 0 && cuantos(r.tareas, 'tarea', 'tareas'),
    r.parciales > 0 && cuantos(r.parciales, 'parcial', 'parciales'),
  ].filter(Boolean).join(' y ')
  return (
    <div className="meta">
      <p>
        {r.necesaria <= 0 ? <>Ya tienes el aprobado, <strong>saques lo que saques</strong> en el examen final.</>
          : r.necesaria > 10 ? <>Ni con un 10 en el examen final apruebas: te quedarías en un <strong>{fmt(r.maxima)}</strong></>
            : <>Para aprobar necesitas un <strong>{fmt(r.necesaria)}</strong> en el examen final.</>}
      </p>
      <small>
        Cuenta {base} con nota, y el final vale {fmtPct(r.peso)}.
        {r.sinNota > 0 && ` Lo que aún no tiene nota (${r.sinNota}) cuenta como la media que llevas.`}
        {r.comoCinco.length > 0 && ` No tienes notas de ${r.comoCinco.join(' ni de ')}: cuentan como un 5.`}
      </small>
    </div>
  )
}

export function Asignatura() {
  const { id } = useParams()
  const ver = (useLocation().state as { ver?: string } | null)?.ver // viene del calendario
  const { asignaturas, entradas } = useStore()
  const [pestana, setPestana] = useState<Tipo | 'todo'>('todo')
  const [editando, setEditando] = useState<Entrada | null>(null)

  useEffect(() => {
    if (!ver) return
    // En el siguiente fotograma, porque al cambiar de pantalla App sube arriba del todo
    const r = requestAnimationFrame(() => {
      const fila = document.getElementById(`entrada-${ver}`)
      fila?.scrollIntoView({ block: 'center' })
      fila?.querySelector<HTMLButtonElement>('.cosa-txt')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(r)
  }, [ver])

  const a = asignaturas.find(x => x.id === id)
  if (!a) return <p className="vacio">No encuentro esa asignatura. <Link to="/asignaturas" className="enlace">Ver todas</Link></p>

  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const lista = propias.filter(e => pestana === 'todo' || e.tipo === pestana).sort(porFecha)
  const porHacer = lista.filter(estaAbierta)
  const entregado = lista.filter(e => !estaAbierta(e)).reverse()

  const bloque = (titulo: string, cosas: Entrada[], vacio: string) => (
    <section>
      <h2>{titulo}</h2>
      {cosas.length ? <ul className="lista">{cosas.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} mostrarAsignatura={false} marcada={e.id === ver} />)}</ul>
        : <p className="vacio">{vacio}</p>}
    </section>
  )

  return (
    <>
      <Link to="/asignaturas" className="volver">Todas las asignaturas</Link>
      <header className="cabecera"><h1><Subrayado a={a}>{a.nombre}</Subrayado></h1></header>

      <div className="cuenta">
        <Cuenta a={a} entradas={entradas} />
        <Aprobar a={a} entradas={entradas} />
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
