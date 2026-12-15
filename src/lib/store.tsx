import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import * as datos from './datos'
import type { Asignatura, Entrada } from './tipos'

interface Store {
  asignaturas: Asignatura[]
  entradas: Entrada[]
  cargando: boolean
  error: string | null
  recargar: () => Promise<void>
  guardarEntrada: (e: Entrada) => Promise<void>
  borrarEntrada: (id: string) => Promise<void>
  guardarAsignatura: (a: Asignatura) => Promise<void>
  borrarAsignatura: (id: string) => Promise<void>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

export function StoreProvider({ children }: { children: ReactNode }) {
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([])
  const [entradas, setEntradas] = useState<Entrada[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const recargar = useCallback(async () => {
    try {
      const c = await datos.cargarTodo()
      setAsignaturas(c.asignaturas)
      setEntradas(c.entradas)
      setError(null)
    } catch (e) {
      setError((e as Error).message ?? String(e))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    recargar()
    // Al volver a la app (p. ej. desde el móvil) traemos lo último
    const alVolver = () => document.visibilityState === 'visible' && recargar()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [recargar])

  // Cambios optimistas: se ve al instante y luego se guarda
  const conGuardado = async (fn: () => Promise<void>) => {
    try { await fn() } catch (e) { setError((e as Error).message); await recargar() }
  }

  const store: Store = {
    asignaturas, entradas, cargando, error, recargar,
    guardarEntrada: e => {
      setEntradas(xs => (xs.some(x => x.id === e.id) ? xs.map(x => (x.id === e.id ? e : x)) : [...xs, e]))
      return conGuardado(() => datos.guardarEntrada(e))
    },
    borrarEntrada: id => {
      setEntradas(xs => xs.filter(x => x.id !== id))
      return conGuardado(() => datos.borrarEntrada(id))
    },
    guardarAsignatura: a => {
      setAsignaturas(xs => (xs.some(x => x.id === a.id) ? xs.map(x => (x.id === a.id ? a : x)) : [...xs, a]))
      return conGuardado(() => datos.guardarAsignatura(a))
    },
    borrarAsignatura: id => {
      setAsignaturas(xs => xs.filter(x => x.id !== id))
      setEntradas(xs => xs.filter(x => x.asignatura_id !== id))
      return conGuardado(() => datos.borrarAsignatura(id))
    },
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
