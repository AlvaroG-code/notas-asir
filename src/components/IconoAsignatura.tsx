// Iconos sencillos (trazos SVG) según la abreviatura de la asignatura
const P: Record<string, string> = {
  PAR: 'M9 2h6v5H9zM2 17h6v5H2zM16 17h6v5h-6zM12 7v5M5 17v-5h14v5', // red
  GBD: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3', // base de datos
  ISO: 'M3 5h18v14H3zM7 10l3 2-3 2M12 15h5', // terminal
  FHW: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', // chip
  LMSGI: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', // código
  SYD: 'M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l7-7', // hoja
}
const LIBRO = 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5'

export function IconoAsignatura({ abrev, color, tam = 40 }: { abrev: string; color: string; tam?: number }) {
  const d = P[abrev.toUpperCase()] ?? LIBRO
  return (
    <span className="icono-asig" style={{ width: tam, height: tam, ['--c' as string]: color }}>
      <svg width={tam * 0.55} height={tam * 0.55} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
    </span>
  )
}
