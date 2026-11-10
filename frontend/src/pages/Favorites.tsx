import { Check, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { outfitsApi } from '../api/endpoints'
import type { Occasion, Outfit } from '../api/types'
import { GarmentImage } from '../components/GarmentImage'
import { Pill } from '../components/Pill'
import { toast } from '../components/Toast'
import { OCCASIONS, OCCASION_LABEL, SLOT_ORDER, shortDate } from '../lib/labels'
import './pages.css'

/** Figma: Screen / Favoritos e Historial */
export default function Favorites() {
  const [outfits, setOutfits] = useState<Outfit[] | null>(null)
  const [filter, setFilter] = useState<Occasion | 'all'>('all')

  useEffect(() => {
    outfitsApi
      .list(true)
      .then(setOutfits)
      .catch(() => setOutfits([]))
  }, [])

  const occasions = useMemo(
    () => OCCASIONS.filter((o) => outfits?.some((x) => x.occasion === o)),
    [outfits],
  )
  const visible = (outfits ?? []).filter((o) => filter === 'all' || o.occasion === filter)

  async function wear(o: Outfit) {
    const updated = await outfitsApi.wear(o.id)
    setOutfits((list) => list?.map((x) => (x.id === o.id ? updated : x)) ?? null)
    toast('¡Anotado! Look puesto hoy')
  }

  async function remove(o: Outfit) {
    if (!confirm(`¿Eliminar «${o.name || 'este look'}» de favoritos?`)) return
    await outfitsApi.remove(o.id)
    setOutfits((list) => list?.filter((x) => x.id !== o.id) ?? null)
  }

  const n = outfits?.length ?? 0

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="t-title">Favoritos</h1>
          <p className="page-head__sub">
            {n} {n === 1 ? 'outfit guardado' : 'outfits guardados'} · historial de uso
          </p>
        </div>
      </header>

      {occasions.length > 0 && (
        <div className="pill-row" style={{ marginBottom: 16 }}>
          <Pill active={filter === 'all'} onClick={() => setFilter('all')}>
            Todos
          </Pill>
          {occasions.map((o) => (
            <Pill key={o} active={filter === o} onClick={() => setFilter(o)}>
              {OCCASION_LABEL[o]}
            </Pill>
          ))}
        </div>
      )}

      {outfits === null ? (
        <div className="stack">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton" style={{ height: 130 }} />
          ))}
        </div>
      ) : n === 0 ? (
        <div className="empty">
          <strong>Aún no tienes looks guardados</strong>
          Genera un outfit y pulsa el corazón para guardarlo aquí.
          <Link to="/generador" className="btn-primary" style={{ marginTop: 8 }}>
            Ir al generador
          </Link>
        </div>
      ) : (
        <div className="stack">
          {visible.map((o) => {
            const pieces = [...o.garments]
              .sort((a, b) => SLOT_ORDER.indexOf(a.category) - SLOT_ORDER.indexOf(b.category))
              .slice(0, 3)
            return (
              <article key={o.id} className="fav-card">
                <div className="fav-card__top">
                  <div className="fav-card__thumbs">
                    {pieces.map((g) => (
                      <GarmentImage key={g.id} garment={g} iconSize={40} className="fav-card__thumb" />
                    ))}
                  </div>
                  <div className="fav-card__info">
                    <p className="fav-card__name">{o.name || `Look #${o.id}`}</p>
                    <p className="fav-card__meta">
                      {o.last_worn_at ? `Último uso: ${shortDate(o.last_worn_at)}` : 'Nunca puesto'}
                      {o.times_worn > 1 && ` · ${o.times_worn} veces`}
                    </p>
                  </div>
                  <button
                    className="square-btn square-btn--ghost"
                    onClick={() => remove(o)}
                    aria-label="Eliminar look"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <button
                  className="wear-btn"
                  onClick={() => wear(o)}
                  disabled={o.worn_today}
                >
                  <Check size={16} strokeWidth={2.5} />
                  {o.worn_today ? 'Puesto hoy' : 'Marcar como puesto hoy'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
