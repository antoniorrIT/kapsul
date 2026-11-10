import { Link } from 'react-router-dom'
import type { Garment } from '../api/types'
import { CATEGORY_SHORT, seasonLabel } from '../lib/labels'
import { GarmentImage } from './GarmentImage'

/** Garment Card (Figma) — ancho de 2 columnas · imagen 1:1 · radio 16 */
export function GarmentCard({ garment }: { garment: Garment }) {
  return (
    <Link to={`/prendas/${garment.id}`} className="garment-card">
      <GarmentImage garment={garment} iconSize={64} className="garment-card__img" />
      <div className="garment-card__body">
        <p className="garment-card__name">{garment.name}</p>
        <p className="garment-card__meta">
          {CATEGORY_SHORT[garment.category]} · {seasonLabel(garment.seasons)}
        </p>
      </div>
    </Link>
  )
}
