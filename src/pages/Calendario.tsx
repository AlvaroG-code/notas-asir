import { useState } from 'react'
import { useStore } from '../lib/store'
import { EntradaFila } from '../components/EntradaFila'
import { EntradaForm, nuevaEntrada } from '../components/EntradaForm'
import type { Entrada } from '../lib/tipos'

const clave = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

export function Calendario() {
  const { asignaturas, entradas } = useStore()
  const hoy = new Date()
  const [mes, setMes] = useState(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
  const [dia, setDia] = useState<Date>(hoy)
  const [editando, setEditando] = useState<Entrada | null>(null)

  const porDia = new Map<string, Entrada[]>()
  for (const e of entradas) {
    if (!e.fecha_entrega) continue
    const k = clave(new Date(e.fecha_entrega))
    porDia.set(k, [...(porDia.get(k) ?? []), e])
  }

  const primero = (mes.getDay() + 6) % 7 // lunes = 0
  const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celdas: (Date | null)[] = [
    ...Array(primero).fill(null),
    ...Array.from({ length: diasMes }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1)),
  ]
  const color = (id: string) => asignaturas.find(a => a.id === id)?.color
  const delDia = (porDia.get(clave(dia)) ?? []).sort((a, b) => a.fecha_entrega!.localeCompare(b.fecha_entrega!))

  return (
    <>
      <header className="cabecera">
        <h1>Calendario</h1>
        <div className="nav-mes">
          <button onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}>‹</button>
          <span>{mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}>›</button>
        </div>
      </header>

      <div className="cal">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <span key={d} className="cal-dsem">{d}</span>)}
        {celdas.map((d, i) => d === null ? <span key={i} /> : (
          <button key={i} onClick={() => setDia(d)}
            className={`cal-dia ${clave(d) === clave(hoy) ? 'hoy' : ''} ${clave(d) === clave(dia) ? 'sel' : ''}`}>
            {d.getDate()}
            <span className="puntos">
              {(porDia.get(clave(d)) ?? []).slice(0, 4).map(e => (
                <i key={e.id} className={e.tipo === 'examen' ? 'examen' : ''} style={{ background: color(e.asignatura_id) }} />
              ))}
            </span>
          </button>
        ))}
      </div>

      <section>
        <h2>{dia.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        {delDia.length ? <ul className="lista">{delDia.map(e => <EntradaFila key={e.id} e={e} onAbrir={setEditando} />)}</ul>
          : <p className="vacio">Nada este día.</p>}
      </section>

      {asignaturas[0] && (
        <button className="fab" aria-label="Añadir" onClick={() => {
          const f = new Date(dia); f.setHours(23, 59, 0, 0)
          setEditando({ ...nuevaEntrada(asignaturas[0].id), fecha_entrega: f.toISOString() })
        }}>+</button>
      )}
      {editando && <EntradaForm inicial={editando} onCerrar={() => setEditando(null)} />}
    </>
  )
}
