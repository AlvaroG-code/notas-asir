import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { fmt, mediaAsignatura, mediaGeneral } from '../lib/notas'
import { textoFecha } from '../lib/fechas'
import { EntradaFila } from '../components/EntradaFila'
import { EntradaForm, nuevaEntrada } from '../components/EntradaForm'
import { Anillo } from '../components/Anillo'
import { IconoAsignatura } from '../components/IconoAsignatura'
import type { Asignatura, Entrada } from '../lib/tipos'

const abierta = (e: Entrada) => e.estado === 'pendiente' || e.estado === 'en_progreso'

function TarjetaAsignatura({ a }: { a: Asignatura }) {
  const { entradas } = useStore()
  const m = mediaAsignatura(a, entradas)
  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const hechas = propias.filter(e => !abierta(e)).length
  const pend = propias.length - hechas
  const proxima = propias
    .filter(e => abierta(e) && e.fecha_entrega)
    .sort((x, y) => x.fecha_entrega!.localeCompare(y.fecha_entrega!))[0]
  const atrasada = proxima && new Date(proxima.fecha_entrega!) < new Date()

  return (
    <Link to={`/asignatura/${a.id}`} className="tarjeta" style={{ ['--c' as string]: a.color }}>
      <div className="tarjeta-top">
        <IconoAsignatura abrev={a.abreviatura} color={a.color} />
        <div className="tarjeta-titulos">
          <span className="tarjeta-abrev">{a.abreviatura}</span>
          <span className="tarjeta-nombre">{a.nombre}</span>
        </div>
        <Anillo valor={m.media} tam={58} aproximada={m.aproximada} />
      </div>

      <div className="tarjeta-progreso">
        <div className="barra"><span style={{ width: propias.length ? `${(hechas / propias.length) * 100}%` : '0%' }} /></div>
        <span>{propias.length ? `${hechas}/${propias.length} hechas` : 'Sin entradas'}</span>
      </div>

      <div className={`tarjeta-proxima ${atrasada ? 'atrasada' : ''}`}>
        {proxima ? (
          <>
            <span className="tp-lbl">{atrasada ? 'Atrasada' : 'Próxima'}</span>
            <span className="tp-titulo">{proxima.tipo === 'examen' ? '📄 ' : ''}{proxima.titulo}</span>
            <span className="tp-fecha">{textoFecha(proxima.fecha_entrega)}</span>
          </>
        ) : (
          <span className="tp-ok">{pend ? `${pend} sin fecha` : '✓ Todo al día'}</span>
        )}
      </div>
    </Link>
  )
}

export function TarjetasAsignaturas() {
  const { asignaturas } = useStore()
  return <div className="tarjetas">{asignaturas.map(a => <TarjetaAsignatura key={a.id} a={a} />)}</div>
}

export function Inicio() {
  const { asignaturas, entradas } = useStore()
  const [editando, setEditando] = useState<Entrada | null>(null)
  const ahora = new Date()
  const en7 = new Date(ahora.getTime() + 7 * 86_400_000)
  const abiertas = entradas.filter(abierta)
  const porFecha = (a: Entrada, b: Entrada) => (a.fecha_entrega ?? '9').localeCompare(b.fecha_entrega ?? '9')

  const atrasadas = abiertas.filter(e => e.fecha_entrega && new Date(e.fecha_entrega) < ahora).sort(porFecha)
  const proximas = abiertas.filter(e => e.fecha_entrega && new Date(e.fecha_entrega) >= ahora && new Date(e.fecha_entrega) <= en7).sort(porFecha)
  const sinCorregir = entradas.filter(e => e.estado === 'entregada').sort(porFecha)
  const media = mediaGeneral(asignaturas, entradas)
  const medias = asignaturas.map(a => mediaAsignatura(a, entradas).media).filter((x): x is number => x !== null)
  const aprobadas = medias.filter(x => x >= 5).length
  const hora = ahora.getHours()
  const saludo = hora < 14 ? 'Buenos días' : hora < 21 ? 'Buenas tardes' : 'Buenas noches'

  const seccion = (titulo: string, lista: Entrada[], vacio: string) => (
    <section>
      <h2>{titulo} <span className="contador">{lista.length}</span></h2>
      {lista.length ? <ul className="lista">{lista.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} />)}</ul>
        : <p className="vacio">{vacio}</p>}
    </section>
  )

  return (
    <>
      <header className="hero">
        <div className="hero-txt">
          <p className="hero-fecha">{ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{saludo} 👋</h1>
          <p className="hero-sub">
            {atrasadas.length ? `Tienes ${atrasadas.length} cosa${atrasadas.length > 1 ? 's' : ''} atrasada${atrasadas.length > 1 ? 's' : ''}. ¡A por ello!`
              : proximas.length ? `Esta semana tienes ${proximas.length} entrega${proximas.length > 1 ? 's' : ''}.`
              : 'No tienes nada urgente esta semana.'}
          </p>
          <div className="hero-stats">
            <div><strong>{abiertas.length}</strong><span>pendientes</span></div>
            <div><strong>{proximas.length}</strong><span>esta semana</span></div>
            <div className={atrasadas.length ? 'mal' : ''}><strong>{atrasadas.length}</strong><span>atrasadas</span></div>
            <div><strong>{medias.length ? `${aprobadas}/${medias.length}` : '—'}</strong><span>aprobadas</span></div>
          </div>
        </div>
        <div className="hero-media">
          <Anillo valor={media} tam={132} grosor={11} color="#fff" texto={fmt(media)} />
          <span>Media general</span>
        </div>
      </header>

      <h2 className="titulo-seccion">Asignaturas</h2>
      <TarjetasAsignaturas />

      {atrasadas.length > 0 && seccion('⚠ Atrasadas', atrasadas, '')}
      {seccion('Próximos 7 días', proximas, 'Nada para esta semana 🎉')}
      {seccion('Entregadas, sin corregir', sinCorregir, 'Nada esperando corrección.')}

      {asignaturas[0] && (
        <button className="fab" aria-label="Añadir" onClick={() => setEditando(nuevaEntrada(asignaturas[0].id))}>+</button>
      )}
      {editando && <EntradaForm inicial={editando} onCerrar={() => setEditando(null)} />}
    </>
  )
}
