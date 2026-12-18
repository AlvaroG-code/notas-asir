import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { estaAbierta, fmt, mediaAsignatura } from '../lib/notas'
import { NotaBoli } from './NotaBoli'
import { Subrayado } from './EntradaFila'

/** Tabla de notas: una fila por asignatura */
export function Boletin() {
  const { asignaturas, entradas } = useStore()
  if (!asignaturas.length) return <p className="vacio">No tienes asignaturas. Añade la primera en <Link to="/ajustes" className="enlace">Ajustes</Link>.</p>
  return (
    <table className="boletin">
      <thead>
        <tr><th>Asignatura</th><th className="num">Exámenes</th><th className="num">Tareas</th><th className="num">Media</th></tr>
      </thead>
      <tbody>
        {asignaturas.map(a => {
          const m = mediaAsignatura(a, entradas)
          const propias = entradas.filter(e => e.asignatura_id === a.id)
          const quedan = propias.filter(estaAbierta).length
          return (
            <tr key={a.id}>
              <td>
                <Link to={`/asignatura/${a.id}`}><Subrayado a={a} /> {a.nombre}</Link>
                <small>
                  {!propias.length ? 'Nada apuntado' : quedan ? `${quedan} por hacer` : 'Todo entregado'}
                  {m.aproximada && ', media aproximada'}
                </small>
              </td>
              <td className="num">{fmt(m.mediaExamenes)}</td>
              <td className="num">{fmt(m.mediaTareas)}</td>
              <td className="num final"><NotaBoli valor={m.media} /></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
