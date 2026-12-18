import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { activarPush, esIOS, instalada, notificacionPrueba } from '../lib/push'
import { importar, nuevoId, type Copia } from '../lib/datos'
import { recordatoriosPorDefecto } from '../components/EntradaForm'
import { guardarTema, leerTema, type Tema } from '../lib/tema'
import type { Asignatura } from '../lib/tipos'

const AVISOS = [[10080, '1 semana'], [4320, '3 días'], [1440, '1 día'], [120, '2 horas'], [60, '1 hora']] as const
const MODOS: [Tema, string][] = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]

function FilaAsignatura({ a }: { a: Asignatura }) {
  const { guardarAsignatura, borrarAsignatura } = useStore()
  const [x, setX] = useState(a)
  const cambiado = JSON.stringify(x) !== JSON.stringify(a)
  return (
    <li className="ajuste-asig">
      <input type="color" value={x.color} onChange={e => setX({ ...x, color: e.target.value })} aria-label="Color" />
      <input className="abrev" value={x.abreviatura} onChange={e => setX({ ...x, abreviatura: e.target.value })} aria-label="Abreviatura" />
      <input className="nombre" value={x.nombre} onChange={e => setX({ ...x, nombre: e.target.value })} aria-label="Nombre" />
      <label className="peso">Exám.
        <input type="number" min={0} max={100} value={x.peso_examenes}
          onChange={e => { const v = Math.max(0, Math.min(100, Number(e.target.value))); setX({ ...x, peso_examenes: v, peso_tareas: 100 - v }) }} />%
      </label>
      <label className="peso">Tareas
        <input type="number" min={0} max={100} value={x.peso_tareas}
          onChange={e => { const v = Math.max(0, Math.min(100, Number(e.target.value))); setX({ ...x, peso_tareas: v, peso_examenes: 100 - v }) }} />%
      </label>
      <span className="acciones">
        {cambiado && <button className="primario" onClick={() => guardarAsignatura(x)}>Guardar</button>}
        <button className="peligro" title="Borrar asignatura" onClick={() => {
          if (confirm(`¿Borrar ${a.nombre} y TODAS sus tareas y exámenes?`)) borrarAsignatura(a.id)
        }}>Borrar</button>
      </span>
    </li>
  )
}

export function Ajustes() {
  const { asignaturas, entradas, guardarAsignatura, recargar } = useStore()
  const [msgPush, setMsgPush] = useState('')
  const [avisos, setAvisos] = useState(recordatoriosPorDefecto())
  const [tema, setTema] = useState(leerTema())
  const fichero = useRef<HTMLInputElement>(null)

  const exportar = () => {
    const blob = new Blob([JSON.stringify({ asignaturas, entradas }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `notas-asir-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  return (
    <>
      <header className="cabecera"><h1>Ajustes</h1></header>

      <section className="panel">
        <h2>Asignaturas y pesos</h2>
        <p className="sub">El % de exámenes y tareas que dice cada profe. Se usa para la media.</p>
        <ul className="lista-ajustes">{asignaturas.map(a => <FilaAsignatura key={a.id + a.peso_examenes + a.nombre} a={a} />)}</ul>
        <button className="secundario" onClick={() => guardarAsignatura({
          id: nuevoId(), nombre: 'Nueva asignatura', abreviatura: 'NUE', color: '#64748b',
          peso_examenes: 60, peso_tareas: 40, orden: asignaturas.length + 1,
        })}>Añadir asignatura</button>
      </section>

      <section className="panel">
        <h2>Notificaciones</h2>
        {esIOS() && !instalada() && (
          <p className="aviso-peq">En iPhone: abre esta web en Safari → botón Compartir → <b>Añadir a pantalla de inicio</b>. Luego abre la app desde el icono y activa aquí las notificaciones.</p>
        )}
        <div className="botones-izq">
          <button className="primario" onClick={async () => setMsgPush(await activarPush())}>Activar recordatorios</button>
          <button className="secundario" onClick={async () => setMsgPush(await notificacionPrueba().catch(e => String(e)))}>Probar notificación</button>
        </div>
        {msgPush && <p className="sub">{msgPush}</p>}
        <p className="sub">Avisos por defecto para lo nuevo que añadas:</p>
        <div className="avisos">
          {AVISOS.map(([min, t]) => (
            <label key={min} className="check">
              <input type="checkbox" checked={avisos.includes(min)} onChange={e => {
                const n = e.target.checked ? [...avisos, min].sort((a, b) => b - a) : avisos.filter(m => m !== min)
                setAvisos(n); localStorage.setItem('notas-asir:avisos', JSON.stringify(n))
              }} />{t}
            </label>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Modo claro u oscuro</h2>
        <div className="segmentado modo" role="group" aria-label="Modo claro u oscuro">
          {MODOS.map(([v, t]) => (
            <button key={v} type="button" className={tema === v ? 'activo' : ''} aria-pressed={tema === v}
              onClick={() => { setTema(v); guardarTema(v) }}>{t}</button>
          ))}
        </div>
        <p className="sub">Automático copia el modo de tu móvil o PC. Se guarda solo en este dispositivo.</p>
      </section>

      <section className="panel">
        <h2>Copia de seguridad</h2>
        <div className="botones-izq">
          <button className="secundario" onClick={exportar}>Exportar copia</button>
          <button className="secundario" onClick={() => fichero.current?.click()}>Importar copia</button>
          <input ref={fichero} type="file" accept="application/json" hidden onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return
            await importar(JSON.parse(await f.text()) as Copia); await recargar(); alert('Copia importada')
          }} />
        </div>
      </section>

      <section className="panel">
        <h2>Cuenta</h2>
        {supabase ? (
          <button className="secundario" onClick={() => supabase!.auth.signOut()}>Cerrar sesión</button>
        ) : (
          <p className="aviso-peq">Modo local: los datos se guardan solo en este navegador. Configura Supabase (ver README) para sincronizar el móvil y el PC.</p>
        )}
      </section>
    </>
  )
}
