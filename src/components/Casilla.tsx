import { useState } from 'react'
import { useStore } from '../lib/store'
import { ESTADOS, type Entrada, type Estado } from '../lib/tipos'

const ACCION: Record<Estado, string> = {
  pendiente: 'Empezar',
  en_progreso: 'Marcar entregada',
  entregada: 'Marcar corregida',
  corregida: 'Volver a pendiente',
}

const siguiente = (e: Estado): Estado => ESTADOS[(ESTADOS.findIndex(s => s.valor === e) + 1) % ESTADOS.length].valor

/** Casilla dibujada a boli: vacía, media raya, tic azul (entregada) y tic rojo (corregida). Al tocarla pasa al siguiente estado. */
export function Casilla({ e }: { e: Entrada }) {
  const { guardarEntrada } = useStore()
  const [tocada, setTocada] = useState(false) // solo se anima el trazo si lo ha marcado el usuario
  const traza = tocada ? 'traza' : ''
  const estado = ESTADOS.find(s => s.valor === e.estado)?.texto
  return (
    <button type="button" className="casilla" title={ACCION[e.estado]}
      aria-label={`${estado}. ${ACCION[e.estado]}: ${e.titulo}`}
      onClick={() => { setTocada(true); guardarEntrada({ ...e, estado: siguiente(e.estado) }) }}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect x="4" y="5" width="17" height="17" rx="2" />
        {e.estado === 'en_progreso' && <path className={traza} d="M6 20L19 7" />}
        {e.estado === 'entregada' && <path key="entregada" className={`tic ${traza}`} d="M8 13l5 6L24 3" />}
        {e.estado === 'corregida' && <path key="corregida" className={`tic en-rojo ${traza}`} d="M8 13l5 6L24 3" />}
      </svg>
    </button>
  )
}
