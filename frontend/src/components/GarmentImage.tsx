import type { Garment } from '../api/types'
import { GarmentIcon } from './GarmentIcon'

interface Props {
  garment: Pick<Garment, 'image' | 'category' | 'name'>
  /** Tamaño del icono cuando no hay foto */
  iconSize?: number
  className?: string
}

/** Fondo blanco con la foto recortada de la prenda (o su icono si no hay foto). */
export function GarmentImage({ garment, iconSize = 56, className = '' }: Props) {
  return (
    <div className={`garment-image ${className}`}>
      {garment.image ? (
        <img src={garment.image} alt={garment.name} loading="lazy" draggable={false} />
      ) : (
        <GarmentIcon category={garment.category} name={garment.name} size={iconSize} />
      )}
    </div>
  )
}
