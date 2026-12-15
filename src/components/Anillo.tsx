/** Anillo circular que se rellena según la nota (0–10) */
export function Anillo({ valor, tam = 64, grosor = 6, color, texto, aproximada }:
  { valor: number | null; tam?: number; grosor?: number; color?: string; texto?: string; aproximada?: boolean }) {
  const r = (tam - grosor) / 2
  const c = 2 * Math.PI * r
  const pct = valor === null ? 0 : Math.max(0, Math.min(1, valor / 10))
  const col = color ?? (valor === null ? 'var(--tenue)' : valor < 5 ? 'var(--rojo)' : valor < 7 ? 'var(--naranja)' : 'var(--verde)')
  return (
    <div className="anillo" style={{ width: tam, height: tam }}>
      <svg width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`}>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="var(--pista)" strokeWidth={grosor} />
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={col} strokeWidth={grosor} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${tam / 2} ${tam / 2})`}
          style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <span className="anillo-txt" style={{ fontSize: tam * 0.26 }}>
        {texto ?? (valor === null ? '—' : valor.toFixed(1).replace('.', ','))}
        {aproximada && <sup>≈</sup>}
      </span>
    </div>
  )
}
