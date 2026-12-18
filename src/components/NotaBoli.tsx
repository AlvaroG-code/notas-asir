import { fmt } from '../lib/notas'

/** Nota escrita en boli rojo y rodeada, como la pone un profe */
export function NotaBoli({ valor, grande }: { valor: number | null; grande?: boolean }) {
  if (valor === null) return <span className="sin-nota">Sin nota</span>
  return (
    <span className={`boli ${grande ? 'boli-grande' : ''}`}>
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M70 6C45-2 8 6 5 29c-3 22 32 29 58 25 24-3 36-18 31-32C89 8 62 2 36 8" fill="none" stroke="currentColor"
          strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {fmt(valor)}
    </span>
  )
}
