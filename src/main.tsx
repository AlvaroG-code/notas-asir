import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/lexend'
import '@fontsource/gochi-hand/latin-400.css'
import './estilos.css'
import { aplicarTema } from './lib/tema'

aplicarTema()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
