import {
  ChevronRight,
  KeyRound,
  LoaderCircle,
  LocateFixed,
  LogOut,
  MapPin,
  Palette,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { authApi, miscApi } from '../api/endpoints'
import type { City, Stats, Style } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { GarmentImage } from '../components/GarmentImage'
import { Pill } from '../components/Pill'
import { Sheet } from '../components/Sheet'
import { toast } from '../components/Toast'
import { STYLE_LABEL, shortDate } from '../lib/labels'
import './pages.css'

type Panel = 'name' | 'location' | 'style' | 'password' | 'delete' | null

/** Pantalla Ajustes y Métricas (diseño propio siguiendo el Design System) */
export default function Settings() {
  const { user, setUser, logout } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [params, setParams] = useSearchParams()
  const [panel, setPanel] = useState<Panel>(
    params.get('editar') === 'ubicacion' ? 'location' : null,
  )

  useEffect(() => {
    miscApi.stats().then(setStats).catch(() => setStats(null))
  }, [])

  function close() {
    setPanel(null)
    if (params.has('editar')) setParams({}, { replace: true })
  }

  if (!user) return null
  const initial = (user.first_name || user.email)[0]?.toUpperCase()
  const usagePct = Math.round((stats?.usage_ratio ?? 0) * 100)
  const maxCat = Math.max(1, ...(stats?.by_category.map((c) => c.count) ?? [1]))

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="t-title">Ajustes</h1>
          <p className="page-head__sub">Tu perfil y métricas del armario</p>
        </div>
      </header>

      {/* Perfil */}
      <section className="card profile">
        <div className="profile__avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="profile__info">
          <p className="t-body-sb" style={{ fontSize: 16 }}>
            {user.first_name || 'Sin nombre'}
          </p>
          <p className="muted t-body">{user.email}</p>
        </div>
        <button className="icon-btn" onClick={() => setPanel('name')} aria-label="Editar nombre">
          <Pencil size={16} />
        </button>
      </section>

      {/* Métricas */}
      <div className="section-head">
        <h2 className="section-title">Métricas</h2>
      </div>
      <div className="stat-grid">
        <StatTile value={stats?.garments} label="Prendas" />
        <StatTile value={stats?.favorites} label="Looks favoritos" />
        <StatTile value={stats?.wears_last_30_days} label="Usos en 30 días" />
        <StatTile value={stats?.forgotten} label="Prendas olvidadas" hint="Sin usar en 30 días" />
      </div>

      <section className="card metric-card">
        <div className="metric-card__row">
          <span className="t-body-sb">Armario en uso</span>
          <span className="t-body-b">{usagePct}%</span>
        </div>
        <div className="bar">
          <span style={{ width: `${usagePct}%` }} />
        </div>
        <p className="muted t-caption" style={{ marginTop: 8 }}>
          Porcentaje de prendas que te has puesto al menos una vez.
        </p>
      </section>

      {stats && stats.garments > 0 && (
        <section className="card metric-card">
          <p className="t-body-sb" style={{ marginBottom: 12 }}>
            Por categoría
          </p>
          {stats.by_category
            .filter((c) => c.count > 0)
            .map((c) => (
              <div key={c.category} className="cat-bar">
                <span className="cat-bar__label">{c.label}</span>
                <div className="bar bar--thin">
                  <span style={{ width: `${(c.count / maxCat) * 100}%` }} />
                </div>
                <span className="cat-bar__n">{c.count}</span>
              </div>
            ))}
        </section>
      )}

      {stats && stats.top_garments.length > 0 && (
        <section className="card metric-card">
          <p className="t-body-sb" style={{ marginBottom: 12 }}>
            Prendas más usadas
          </p>
          {stats.top_garments.map((g) => (
            <div key={g.id} className="top-row">
              <GarmentImage garment={g} iconSize={28} className="top-row__img" />
              <span className="top-row__name">{g.name}</span>
              <span className="muted t-caption-m">
                {g.times_worn} {g.times_worn === 1 ? 'uso' : 'usos'}
              </span>
            </div>
          ))}
        </section>
      )}

      {stats && stats.history.length > 0 && (
        <section className="card metric-card">
          <p className="t-body-sb" style={{ marginBottom: 8 }}>
            Historial reciente
          </p>
          {stats.history.slice(0, 5).map((h, i) => (
            <div key={i} className="history-row">
              <span>{h.outfit}</span>
              <span className="muted">{shortDate(h.date)}</span>
            </div>
          ))}
        </section>
      )}

      {/* Preferencias */}
      <div className="section-head">
        <h2 className="section-title">Preferencias</h2>
      </div>
      <div className="card list">
        <Row icon={<MapPin size={18} />} label="Ubicación" value={user.city || 'Sin definir'} onClick={() => setPanel('location')} />
        <Row icon={<Palette size={18} />} label="Estilo preferido" value={STYLE_LABEL[user.preferred_style]} onClick={() => setPanel('style')} />
      </div>

      <div className="section-head">
        <h2 className="section-title">Cuenta</h2>
      </div>
      <div className="card list">
        <Row icon={<KeyRound size={18} />} label="Cambiar contraseña" onClick={() => setPanel('password')} />
        <Row icon={<LogOut size={18} />} label="Cerrar sesión" onClick={logout} />
        <Row icon={<Trash2 size={18} />} label="Eliminar cuenta" danger onClick={() => setPanel('delete')} />
      </div>
      <p className="muted t-caption" style={{ textAlign: 'center', marginTop: 20 }}>
        Kapsul v0.1 · Proyecto 2º DAW
      </p>

      {/* Paneles */}
      <NameSheet open={panel === 'name'} onClose={close} initial={user.first_name} onSaved={setUser} />
      <LocationSheet open={panel === 'location'} onClose={close} onSaved={setUser} />
      <Sheet open={panel === 'style'} title="Estilo preferido" onClose={close}>
        <div className="pill-wrap">
          {(Object.keys(STYLE_LABEL) as Style[]).map((s) => (
            <Pill
              key={s}
              active={user.preferred_style === s}
              onClick={async () => {
                setUser(await authApi.update({ preferred_style: s }))
                close()
              }}
            >
              {STYLE_LABEL[s]}
            </Pill>
          ))}
        </div>
      </Sheet>
      <PasswordSheet open={panel === 'password'} onClose={close} />
      <Sheet open={panel === 'delete'} title="Eliminar cuenta" onClose={close}>
        <p className="muted t-body" style={{ marginBottom: 20 }}>
          Se borrarán tu armario, tus looks y tu historial. Esta acción no se puede deshacer.
        </p>
        <button
          className="btn-secondary btn-danger"
          onClick={async () => {
            await authApi.remove()
            logout()
          }}
        >
          <Trash2 size={18} /> Eliminar definitivamente
        </button>
      </Sheet>
    </>
  )
}

function StatTile({ value, label, hint }: { value?: number; label: string; hint?: string }) {
  return (
    <div className="card stat-tile" title={hint}>
      <span className="stat-tile__value">{value ?? '–'}</span>
      <span className="stat-tile__label">{label}</span>
    </div>
  )
}

function Row(props: { icon: ReactNode; label: string; value?: string; danger?: boolean; onClick: () => void }) {
  return (
    <button className={`list-row${props.danger ? ' btn-danger' : ''}`} onClick={props.onClick}>
      <span className="list-row__icon">{props.icon}</span>
      <span className="list-row__label">{props.label}</span>
      {props.value && <span className="list-row__value">{props.value}</span>}
      <ChevronRight size={18} className="muted" />
    </button>
  )
}

type SheetProps = { open: boolean; onClose: () => void }

function NameSheet({ open, onClose, initial, onSaved }: SheetProps & { initial: string; onSaved: (u: import('../api/types').User) => void }) {
  const [name, setName] = useState(initial)
  useEffect(() => setName(initial), [initial, open])
  async function submit(e: FormEvent) {
    e.preventDefault()
    onSaved(await authApi.update({ first_name: name.trim() }))
    toast('Nombre actualizado')
    onClose()
  }
  return (
    <Sheet open={open} title="Tu nombre" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">
          <span className="field__label">Nombre</span>
          <input className="input" value={name} maxLength={150} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn-primary" type="submit">Guardar</button>
      </form>
    </Sheet>
  )
}

function LocationSheet({ open, onClose, onSaved }: SheetProps & { onSaved: (u: import('../api/types').User) => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<City[]>([])
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([])
      return
    }
    const t = setTimeout(() => miscApi.cities(q).then(setResults).catch(() => setResults([])), 300)
    return () => clearTimeout(t)
  }, [q])

  async function save(city: string, latitude: number, longitude: number) {
    onSaved(await authApi.update({ city, latitude, longitude }))
    toast(`Ubicación: ${city}`)
    setQ('')
    onClose()
  }

  function useGps() {
    if (!navigator.geolocation) return toast('Tu navegador no permite geolocalización')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        save('Mi ubicación', Number(pos.coords.latitude.toFixed(3)), Number(pos.coords.longitude.toFixed(3)))
      },
      () => {
        setLocating(false)
        toast('No se pudo obtener tu ubicación')
      },
      { timeout: 10000 },
    )
  }

  return (
    <Sheet open={open} title="Ubicación para el clima" onClose={onClose}>
      <button className="btn-secondary" onClick={useGps} disabled={locating} style={{ marginBottom: 16 }}>
        {locating ? <LoaderCircle size={18} className="spin" /> : <LocateFixed size={18} />}
        Usar mi ubicación actual
      </button>
      <label className="search">
        <Search size={20} aria-hidden="true" />
        <span className="sr-only">Buscar ciudad</span>
        <input className="input" placeholder="Buscar ciudad…" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="city-list">
        {results.map((c) => (
          <button key={`${c.latitude},${c.longitude}`} className="city-row" onClick={() => save(c.name, c.latitude, c.longitude)}>
            <MapPin size={16} className="muted" />
            <span>
              {c.name}
              <span className="muted"> · {[c.region, c.country].filter(Boolean).join(', ')}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function PasswordSheet({ open, onClose }: SheetProps) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState<string | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await authApi.changePassword(current, next)
      toast('Contraseña actualizada')
      setCurrent('')
      setNext('')
      onClose()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <Sheet open={open} title="Cambiar contraseña" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">
          <span className="field__label">Contraseña actual</span>
          <input className="input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Nueva contraseña</span>
          <input className="input" type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn-primary" type="submit" disabled={!current || next.length < 8}>
          Actualizar contraseña
        </button>
      </form>
    </Sheet>
  )
}
