import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import { Inicio } from './pages/Inicio'
import { Asignaturas } from './pages/Asignaturas'
import { Asignatura } from './pages/Asignatura'
import { Calendario } from './pages/Calendario'
import { Ajustes } from './pages/Ajustes'
import { Login } from './pages/Login'

const NAV = [
  ['/', '🏠', 'Inicio'],
  ['/asignaturas', '📚', 'Asignaturas'],
  ['/calendario', '📅', 'Calendario'],
  ['/ajustes', '⚙️', 'Ajustes'],
] as const

function Contenido() {
  const { cargando, error, asignaturas } = useStore()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="app">
      <nav className="nav">
        <div className="marca"><img src="/icon.svg" alt="" width={28} /> Notas ASIR</div>
        {NAV.map(([to, ico, txt]) => (
          <NavLink key={to} to={to} end={to === '/'}><span className="ico">{ico}</span><span>{txt}</span></NavLink>
        ))}
        {!supabase && <span className="modo-local" title="Datos guardados solo en este navegador">Modo local</span>}
      </nav>
      <main className="principal">
        {error && <p className="error">{error}</p>}
        {cargando ? <p className="vacio">Cargando…</p> : (
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/asignaturas" element={<Asignaturas />} />
            <Route path="/asignatura/:id" element={<Asignatura />} />
            <Route path="/calendario" element={<Calendario />} />
            <Route path="/ajustes" element={<Ajustes />} />
          </Routes>
        )}
      </main>
      <nav className="sep" aria-label="Asignaturas">
        {asignaturas.map(a => (
          <NavLink key={a.id} to={`/asignatura/${a.id}`} title={a.nombre} style={{ ['--c' as string]: a.color }}>{a.abreviatura}</NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  const [sesion, setSesion] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (supabase && sesion === undefined) return null
  if (supabase && !sesion) return <Login />
  return (
    <HashRouter>
      <StoreProvider key={sesion?.user.id ?? 'local'}><Contenido /></StoreProvider>
    </HashRouter>
  )
}
