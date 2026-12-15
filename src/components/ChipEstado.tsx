import { ESTADOS, type Estado } from '../lib/tipos'

export function ChipEstado({ estado, onClick }: { estado: Estado; onClick?: () => void }) {
  const texto = ESTADOS.find(s => s.valor === estado)?.texto
  return (
    <button type="button" className={`chip chip-${estado}`} onClick={onClick}
      title={onClick ? 'Toca para pasar al siguiente estado' : undefined}>
      {texto}
    </button>
  )
}

export const siguienteEstado = (e: Estado): Estado => {
  const i = ESTADOS.findIndex(s => s.valor === e)
  return ESTADOS[(i + 1) % ESTADOS.length].valor
}
