// Modo claro u oscuro. Se guarda en cada dispositivo; "auto" copia el del sistema.
// index.html repite lo básico antes de pintar, para que no haya un destello blanco al abrir.
export type Tema = 'auto' | 'claro' | 'oscuro'
const CLAVE = 'notas-asir:tema'
const sistema = matchMedia('(prefers-color-scheme: dark)')

export function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE)
    return t === 'claro' || t === 'oscuro' ? t : 'auto'
  } catch { return 'auto' }
}

export function aplicarTema(t: Tema = leerTema()) {
  const oscuro = t === 'oscuro' || (t === 'auto' && sistema.matches)
  document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#1a2350' : '#ffffff')
}

export function guardarTema(t: Tema) {
  try { localStorage.setItem(CLAVE, t) } catch { /* sin almacenamiento: vale para esta visita */ }
  aplicarTema(t)
}

sistema.addEventListener('change', () => aplicarTema())
