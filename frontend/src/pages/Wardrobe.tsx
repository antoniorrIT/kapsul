import { Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { garmentsApi } from '../api/endpoints'
import type { Category, Garment } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ColorSwatch } from '../components/ColorSwatch'
import { GarmentCard } from '../components/GarmentCard'
import { Pill } from '../components/Pill'
import { Sheet } from '../components/Sheet'
import { WeatherPill } from '../components/WeatherPill'
import { useWeather } from '../hooks/useWeather'
import { PALETTE } from '../lib/color'
import { CATEGORY_ORDER, CATEGORY_PLURAL, SEASON_PRESETS } from '../lib/labels'
import './pages.css'

/** Figma: Screen / Mi Armario */
export default function Wardrobe() {
  const { user } = useAuth()
  const { weather, hasLocation } = useWeather()
  const [garments, setGarments] = useState<Garment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [season, setSeason] = useState<string | null>(null)
  const [color, setColor] = useState<string | null>(null)

  useEffect(() => {
    garmentsApi
      .list()
      .then(setGarments)
      .catch((e: Error) => setError(e.message))
  }, [])

  const counts = useMemo(() => {
    const c: Partial<Record<Category, number>> = {}
    garments?.forEach((g) => (c[g.category] = (c[g.category] ?? 0) + 1))
    return c
  }, [garments])

  const visible = useMemo(() => {
    if (!garments) return []
    const q = query.trim().toLowerCase()
    const preset = SEASON_PRESETS.find((p) => p.id === season)
    return garments.filter((g) => {
      if (category !== 'all' && g.category !== category) return false
      if (q && !`${g.name} ${g.color_name} ${g.brand}`.toLowerCase().includes(q)) return false
      if (color && g.color_hex.toLowerCase() !== color.toLowerCase()) return false
      if (preset && preset.id !== 'all') {
        const all = g.seasons.length === 0 || g.seasons.length === 4
        if (!all && !preset.seasons.some((s) => g.seasons.includes(s))) return false
      }
      return true
    })
  }, [garments, query, category, season, color])

  const activeFilters = Number(Boolean(season)) + Number(Boolean(color))
  const total = garments?.length ?? 0

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="greeting">Hola, {user?.first_name || 'de nuevo'}</h1>
          <p className="page-head__sub">
            {total} {total === 1 ? 'prenda registrada' : 'prendas registradas'}
          </p>
        </div>
        <WeatherPill weather={weather} hasLocation={hasLocation} />
      </header>

      <label className="search">
        <Search size={20} aria-hidden="true" />
        <span className="sr-only">Buscar</span>
        <input
          className="input input--search"
          type="search"
          placeholder="Buscar por prenda o color..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      <div className="pill-row wardrobe__cats" role="toolbar" aria-label="Categorías">
        <Pill active={category === 'all'} onClick={() => setCategory('all')}>
          Todos ({total})
        </Pill>
        {CATEGORY_ORDER.filter((c) => counts[c]).map((c) => (
          <Pill key={c} active={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_PLURAL[c]} ({counts[c]})
          </Pill>
        ))}
      </div>

      <div className="section-head">
        <h2 className="section-title">Tus prendas</h2>
        <button className="filter-btn" onClick={() => setFilterOpen(true)}>
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filtrar{activeFilters > 0 && ` (${activeFilters})`}
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {garments === null && !error ? (
        <div className="garment-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: '0.7' }} />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="empty">
          <strong>Tu armario está vacío</strong>
          Haz una foto a tu primera prenda: Kapsul eliminará el fondo automáticamente.
          <Link to="/prendas/nueva" className="btn-primary" style={{ marginTop: 8 }}>
            Añadir prenda
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">No hay prendas que coincidan con la búsqueda.</div>
      ) : (
        <div className="garment-grid">
          {visible.map((g) => (
            <GarmentCard key={g.id} garment={g} />
          ))}
        </div>
      )}

      <Sheet open={filterOpen} title="Filtrar prendas" onClose={() => setFilterOpen(false)}>
        <p className="field__label">Temporada</p>
        <div className="pill-wrap" style={{ marginBottom: 20 }}>
          {SEASON_PRESETS.map((p) => (
            <Pill
              key={p.id}
              active={season === p.id}
              onClick={() => setSeason(season === p.id ? null : p.id)}
            >
              {p.label}
            </Pill>
          ))}
        </div>
        <p className="field__label">Color</p>
        <div className="swatch-row" style={{ marginBottom: 24 }}>
          {PALETTE.map((s) => (
            <ColorSwatch
              key={s.hex}
              hex={s.hex}
              name={s.name}
              selected={color === s.hex}
              onSelect={() => setColor(color === s.hex ? null : s.hex)}
            />
          ))}
        </div>
        <div className="sheet-actions">
          <button
            className="btn-secondary"
            onClick={() => {
              setSeason(null)
              setColor(null)
            }}
          >
            Quitar filtros
          </button>
          <button className="btn-primary" onClick={() => setFilterOpen(false)}>
            Ver {visible.length} prendas
          </button>
        </div>
      </Sheet>
    </>
  )
}
