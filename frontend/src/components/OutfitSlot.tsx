import { Lock, LockOpen, RefreshCw } from 'lucide-react'
import type { Garment } from '../api/types'
import { CATEGORY_LONG } from '../lib/labels'
import { ColorChip } from './ColorSwatch'
import { GarmentImage } from './GarmentImage'

/** Outfit Slot (Figma) — 358 × 100 · miniatura 80 × 80 · Locked = Off / On */
interface Props {
  garment: Garment
  locked: boolean
  busy?: boolean
  onToggleLock: () => void
  onSwap: () => void
}

export function OutfitSlot({ garment, locked, busy, onToggleLock, onSwap }: Props) {
  return (
    <article className="outfit-slot">
      <GarmentImage garment={garment} iconSize={64} className="outfit-slot__img" />
      <div className="outfit-slot__body">
        <p className="outfit-slot__name">{garment.name}</p>
        <p className="outfit-slot__cat">{CATEGORY_LONG[garment.category]}</p>
        <ColorChip hex={garment.color_hex} name={garment.color_name} />
      </div>
      <div className="outfit-slot__actions">
        <button
          className={`square-btn${locked ? ' is-on' : ''}`}
          onClick={onToggleLock}
          aria-pressed={locked}
          aria-label={locked ? 'Desbloquear prenda' : 'Bloquear prenda'}
        >
          {locked ? <Lock size={16} /> : <LockOpen size={16} />}
        </button>
        <button
          className="square-btn"
          onClick={onSwap}
          disabled={locked || busy}
          aria-label="Cambiar esta prenda"
        >
          <RefreshCw size={16} className={busy ? 'spin' : undefined} />
        </button>
      </div>
    </article>
  )
}
