import { Heart, LoaderCircle, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { outfitsApi } from '../api/endpoints'
import type { GenerateResponse, Garment, Occasion } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { OutfitSlot } from '../components/OutfitSlot'
import { Pill } from '../components/Pill'
import { Sheet } from '../components/Sheet'
import { toast } from '../components/Toast'
import { WeatherPill } from '../components/WeatherPill'
import { useWeather } from '../hooks/useWeather'
import {
  OCCASIONS,
  OCCASION_LABEL,
  SEASON_LABEL,
  SLOT_ORDER,
  currentSeason,
  shortDate,
} from '../lib/labels'
import './pages.css'

const sortSlots = (gs: Garment[]) =>
  [...gs].sort((a, b) => SLOT_ORDER.indexOf(a.category) - SLOT_ORDER.indexOf(b.category))

/** Figma: Screen / Generador Outfits */
export default function Generator() {
  const { user } = useAuth()
  const { weather: liveWeather, hasLocation } = useWeather()
  const [occasion, setOccasion] = useState<Occasion>('casual')
  const [manualTemp, setManualTemp] = useState<number | null>(null)
  const [result, setResult] = useState<GenerateResponse | null>(null)
  const [garments, setGarments] = useState<Garment[]>([])
  const [locked, setLocked] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [swapping, setSwapping] = useState<number | null>(null)
  const [savedId, setSavedId] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [lookName, setLookName] = useState('')

  const generate = useCallback(
    async (opts: { lockedIds?: number[]; excludeIds?: number[]; swapId?: number } = {}) => {
      if (opts.swapId) setSwapping(opts.swapId)
      else setLoading(true)
      try {
        const res = await outfitsApi.generate({
          occasion,
          temperature: manualTemp,
          count: 1,
          locked_ids: opts.lockedIds,
          exclude_ids: opts.excludeIds,
        })
        setResult(res)
        setGarments(sortSlots(res.suggestions[0]?.garments ?? []))
        setSavedId(null)
      } catch (e) {
        toast((e as Error).message)
      } finally {
        setLoading(false)
        setSwapping(null)
      }
    },
    [occasion, manualTemp],
  )

  // Genera al entrar y cuando cambian ocasión / temperatura
  useEffect(() => {
    generate({ lockedIds: [...locked] })
  }, [generate])

  function newLook() {
    const lockedIds = garments.filter((g) => locked.has(g.id)).map((g) => g.id)
    const excludeIds = garments.filter((g) => !locked.has(g.id)).map((g) => g.id)
    generate({ lockedIds, excludeIds })
  }

  function swap(g: Garment) {
    // Mantiene el resto de prendas y busca otra para este hueco
    const others = garments.filter((x) => x.id !== g.id).map((x) => x.id)
    generate({ lockedIds: others, excludeIds: [g.id], swapId: g.id })
  }

  function toggleLock(id: number) {
    setLocked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function toggleSave() {
    if (savedId) {
      await outfitsApi.remove(savedId)
      setSavedId(null)
      toast('Look eliminado de favoritos')
      return
    }
    setLookName(`Look ${OCCASION_LABEL[occasion].toLowerCase()} · ${shortDate(new Date().toISOString().slice(0, 10))}`)
    setSaveOpen(true)
  }

  async function confirmSave() {
    const outfit = await outfitsApi.create({
      name: lookName.trim(),
      garment_ids: garments.map((g) => g.id),
      occasion,
      temperature: result?.temperature ?? null,
      score: result?.suggestions[0]?.score,
      is_favorite: true,
    })
    setSavedId(outfit.id)
    setSaveOpen(false)
    toast('Look guardado en favoritos')
  }

  const weather = useMemo(() => {
    if (manualTemp != null) return null
    return result?.weather ?? liveWeather
  }, [manualTemp, result, liveWeather])

  const reasons = result?.suggestions[0]?.reasons ?? []

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="t-title">Generador</h1>
          <p className="page-head__sub">
            {manualTemp != null ? `Para ${manualTemp}°C (manual)` : 'Basado en tu clima actual'}
          </p>
        </div>
        <button
          className="icon-btn icon-btn--lg"
          onClick={() => setSettingsOpen(true)}
          aria-label="Ajustes del generador"
        >
          <SlidersHorizontal size={20} />
        </button>
      </header>

      <div className="pill-row" style={{ marginBottom: 16 }}>
        {manualTemp != null ? (
          <span className="pill pill--outline">{manualTemp}°C · Manual</span>
        ) : (
          <WeatherPill weather={weather} hasLocation={hasLocation} />
        )}
        <Pill active onClick={() => setSettingsOpen(true)}>
          {OCCASION_LABEL[occasion]}
        </Pill>
        <Pill onClick={() => setSettingsOpen(true)}>{SEASON_LABEL[currentSeason()]}</Pill>
      </div>

      {loading ? (
        <div className="stack">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 100 }} />
          ))}
        </div>
      ) : garments.length === 0 ? (
        <div className="empty">
          <strong>Aún no puedo crear un look</strong>
          {result?.message ?? 'Añade más prendas a tu armario.'}
          <Link to="/prendas/nueva" className="btn-primary" style={{ marginTop: 8 }}>
            Añadir prenda
          </Link>
        </div>
      ) : (
        <div className="stack">
          {garments.map((g) => (
            <OutfitSlot
              key={g.id}
              garment={g}
              locked={locked.has(g.id)}
              busy={swapping === g.id}
              onToggleLock={() => toggleLock(g.id)}
              onSwap={() => swap(g)}
            />
          ))}
        </div>
      )}

      {garments.length > 0 && (
        <>
          <div className="generator-actions">
            <button
              className={`heart-btn${savedId ? ' is-on' : ''}`}
              onClick={toggleSave}
              aria-pressed={Boolean(savedId)}
              aria-label={savedId ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            >
              <Heart size={24} fill={savedId ? 'currentColor' : 'none'} />
            </button>
            <button className="btn-primary" onClick={newLook} disabled={loading || swapping != null}>
              {loading ? <LoaderCircle size={20} className="spin" /> : <Sparkles size={20} />}
              Generar Nuevo Look
            </button>
          </div>
          {reasons.length > 0 && (
            <p className="generator-reasons">
              {reasons.join(' · ')}
              {result?.rule && !reasons.includes(result.rule) ? ` · ${result.rule}` : ''}
            </p>
          )}
        </>
      )}

      <Sheet open={settingsOpen} title="Ajustes del generador" onClose={() => setSettingsOpen(false)}>
        <p className="field__label">Ocasión</p>
        <div className="pill-wrap" style={{ marginBottom: 20 }}>
          {OCCASIONS.map((o) => (
            <Pill key={o} active={occasion === o} onClick={() => setOccasion(o)}>
              {OCCASION_LABEL[o]}
            </Pill>
          ))}
        </div>
        <p className="field__label">Temperatura</p>
        <div className="pill-wrap" style={{ marginBottom: 12 }}>
          <Pill active={manualTemp == null} onClick={() => setManualTemp(null)}>
            Clima actual{user?.city ? ` (${user.city})` : ''}
          </Pill>
          <Pill active={manualTemp != null} onClick={() => setManualTemp(manualTemp ?? 18)}>
            Manual
          </Pill>
        </div>
        {manualTemp != null && (
          <label className="range">
            <input
              type="range"
              min={-5}
              max={40}
              value={manualTemp}
              onChange={(e) => setManualTemp(Number(e.target.value))}
            />
            <span>{manualTemp}°C</span>
          </label>
        )}
        <button className="btn-primary" style={{ marginTop: 20 }} onClick={() => setSettingsOpen(false)}>
          Listo
        </button>
      </Sheet>

      <Sheet open={saveOpen} title="Guardar look" onClose={() => setSaveOpen(false)}>
        <label className="field">
          <span className="field__label">Nombre del look</span>
          <input
            className="input"
            value={lookName}
            maxLength={80}
            autoFocus
            onChange={(e) => setLookName(e.target.value)}
          />
        </label>
        <button className="btn-primary" onClick={confirmSave}>
          <Heart size={18} /> Guardar en favoritos
        </button>
      </Sheet>
    </>
  )
}
