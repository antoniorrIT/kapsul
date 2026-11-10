import { LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import logo from '../assets/logo-full.png'
import { useAuth } from '../auth/AuthContext'
import './pages.css'

/** Login y registro (diseño propio siguiendo el Design System) */
export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const isLogin = mode === 'login'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (isLogin) await login(email, password)
      else await register(name, email, password)
    } catch (err) {
      const msg = (err as Error).message
      setError(
        msg.includes('No active account')
          ? 'Email o contraseña incorrectos.'
          : msg,
      )
      setLoading(false)
    }
  }

  return (
    <main className="app auth">
      <div className="auth__brand">
        <img src={logo} alt="Kapsul — Tu armario, inteligente" width={200} />
      </div>

      <h1 className="t-display auth__title">
        {isLogin ? 'Tu armario, resuelto' : 'Crea tu armario'}
      </h1>
      <p className="muted t-body auth__sub">
        {isLogin
          ? 'Combina tus prendas y recibe sugerencias según el tiempo.'
          : 'Digitaliza tu ropa y deja de pensar qué ponerte cada mañana.'}
      </p>

      <form onSubmit={onSubmit} noValidate={false}>
        {!isLogin && (
          <label className="field">
            <span className="field__label">Nombre</span>
            <input
              className="input"
              autoComplete="given-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        <label className="field">
          <span className="field__label">Email</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field__label">Contraseña</span>
          <input
            className="input"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            minLength={isLogin ? undefined : 8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn-primary btn-primary--lg" type="submit" disabled={loading}>
          {loading && <LoaderCircle size={20} className="spin" />}
          {isLogin ? 'Iniciar sesión' : 'Crear cuenta'}
        </button>
      </form>

      <p className="auth__switch">
        {isLogin ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
        <Link to={isLogin ? '/registro' : '/login'}>{isLogin ? 'Regístrate' : 'Inicia sesión'}</Link>
      </p>
    </main>
  )
}
