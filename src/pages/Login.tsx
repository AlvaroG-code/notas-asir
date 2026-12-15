import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export function Login() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [modo, setModo] = useState<'entrar' | 'registro'>('entrar')
  const [msg, setMsg] = useState('')

  const enviar = async (e: FormEvent) => {
    e.preventDefault(); setMsg('')
    const r = modo === 'entrar'
      ? await supabase!.auth.signInWithPassword({ email, password: pass })
      : await supabase!.auth.signUp({ email, password: pass })
    if (r.error) setMsg(r.error.message)
    else if (modo === 'registro' && !r.data.session) setMsg('Revisa tu correo para confirmar la cuenta y luego entra.')
  }

  return (
    <div className="login">
      <form className="modal" onSubmit={enviar}>
        <img src="/icon-192.png" alt="" width={64} height={64} />
        <h1>Mis notas ASIR</h1>
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label>Contraseña<input type="password" value={pass} onChange={e => setPass(e.target.value)} required minLength={6}
          autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} /></label>
        <button className="primario" type="submit">{modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
        <button type="button" className="enlace" onClick={() => setModo(modo === 'entrar' ? 'registro' : 'entrar')}>
          {modo === 'entrar' ? '¿No tienes cuenta? Crear una' : 'Ya tengo cuenta'}
        </button>
        {msg && <p className="sub">{msg}</p>}
      </form>
    </div>
  )
}
