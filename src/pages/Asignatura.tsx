import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { fmt, mediaAsignatura, notaNecesaria } from '../lib/notas'
import { EntradaFila } from '../components/EntradaFila'
import { EntradaForm, nuevaEntrada } from '../components/EntradaForm'
import { Anillo } from '../components/Anillo'
import { IconoAsignatura } from '../components/IconoAsignatura'
import { ESTADOS, type Entrada, type Estado, type Tipo } from '../lib/tipos'

export function Asignatura() {
  const { id } = useParams()
  const { asignaturas, entradas } = useStore()
  const [pestana, setPestana] = useState<Tipo | 'todo'>('todo')
  const [filtro, setFiltro] = useState<Estado | 'todos'>('todos')
  const [objetivo, setObjetivo] = useState(5)
  const [editando, setEditando] = useState<Entrada | null>(null)

  const a = asignaturas.find(x => x.id === id)
  if (!a) return <p className="vacio">Asignatura no encontrada. <Link to="/">Volver</Link></p>

  const propias = entradas.filter(e => e.asignatura_id === a.id)
  const m = mediaAsignatura(a, entradas)
  const necesito = notaNecesaria(a, entradas, objetivo)
  const lista = propias
    .filter(e => pestana === 'todo' || e.tipo === pestana)
    .filter(e => filtro === 'todos' || e.estado === filtro)
    .sort((x, y) => (x.fecha_entrega ?? '9').localeCompare(y.fecha_entrega ?? '9'))

  return (
    <div style={{ ['--c' as string]: a.color }}>
      <Link to="/asignaturas" className="volver">← Asignaturas</Link>
      <header className="banner">
        <div className="banner-izq">
          <IconoAsignatura abrev={a.abreviatura} color="#fff" tam={52} />
          <div>
            <span className="banner-abrev">{a.abreviatura}</span>
            <h1>{a.nombre}</h1>
            <p className="banner-pesos">Exámenes {a.peso_examenes}% · Tareas {a.peso_tareas}%</p>
          </div>
        </div>
        <Anillo valor={m.media} tam={108} grosor={10} color="#fff" texto={fmt(m.media)} aproximada={m.aproximada} />
      </header>

      <div className="stats">
        <div className="stat"><span>Media exámenes</span><strong>{fmt(m.mediaExamenes)}</strong></div>
        <div className="stat"><span>Media tareas</span><strong>{fmt(m.mediaTareas)}</strong></div>
        <div className="stat"><span>Pendientes</span><strong>{propias.filter(e => e.estado === 'pendiente' || e.estado === 'en_progreso').length}</strong></div>
        <div className="stat stat-objetivo">
          <span>Para un&nbsp;
            <select className="mini" value={objetivo} onChange={e => setObjetivo(Number(e.target.value))}>
              {[5, 6, 7, 8, 9, 10].map(n => <option key={n}>{n}</option>)}
            </select>&nbsp;necesitas</span>
          <strong>
            {necesito === null ? '—' : necesito <= 0 ? '¡Ya lo tienes!' : necesito > 10 ? 'Imposible 😬' : fmt(necesito)}
          </strong>
          <small>en el próximo examen</small>
        </div>
      </div>
      {m.aproximada && <p className="aviso-peq">≈ Media aproximada: todavía no hay notas de {m.mediaExamenes === null ? 'exámenes' : 'tareas'}.</p>}

      <div className="segmentado pestanas">
        {([['todo', 'Todo'], ['tarea', 'Tareas'], ['examen', 'Exámenes']] as const).map(([v, t]) => (
          <button key={v} className={pestana === v ? 'activo' : ''} onClick={() => setPestana(v)}>
            {t} <span className="contador">{propias.filter(e => v === 'todo' || e.tipo === v).length}</span>
          </button>
        ))}
      </div>
      <div className="filtros">
        <button className={`chip ${filtro === 'todos' ? 'chip-sel' : ''}`} onClick={() => setFiltro('todos')}>Todos</button>
        {ESTADOS.map(s => (
          <button key={s.valor} className={`chip chip-${s.valor} ${filtro === s.valor ? 'chip-sel' : 'chip-apagado'}`}
            onClick={() => setFiltro(s.valor)}>{s.texto}</button>
        ))}
      </div>

      {lista.length
        ? <ul className="lista">{lista.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} mostrarAsignatura={false} />)}</ul>
        : <p className="vacio">No hay nada aquí todavía. Pulsa + para añadir.</p>}

      <button className="fab" aria-label="Añadir"
        onClick={() => setEditando(nuevaEntrada(a.id, pestana === 'examen' ? 'examen' : 'tarea'))}>+</button>
      {editando && <EntradaForm inicial={editando} onCerrar={() => setEditando(null)} />}
    </div>
  )
}
