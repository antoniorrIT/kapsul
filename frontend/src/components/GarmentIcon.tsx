import type { Category } from '../api/types'

/**
 * Garment Icon (Figma: Atoms/Showcase) — Tee / Pants / Shoes / Hoodie
 * + Coat / Dress / Bag para el resto de categorías.
 */
type IconType = 'tee' | 'pants' | 'shoes' | 'hoodie' | 'coat' | 'dress' | 'bag'

const PATHS: Record<IconType, string[]> = {
  tee: [
    'M8.5 3.5 4 5.8 2.6 10.2l3.4 1.2V20.5h12V11.4l3.4-1.2L20 5.8l-4.5-2.3c-.6 1.6-1.9 2.6-3.5 2.6s-2.9-1-3.5-2.6Z',
  ],
  pants: ['M6.5 3.5h11l1 17h-4.6L12 9.5l-1.9 11H5.5l1-17Z', 'M6.4 6.5h11.2'],
  shoes: [
    'M2.5 17.5v-2.6c0-.8.7-1.3 1.5-1.1l3.3.7 3.2-3.6 1.6 1.4 1.3-1c1.6 2.3 4.4 2.9 6.6 3.3.9.2 1.5.9 1.5 1.8v1.1H2.5Z',
  ],
  hoodie: [
    'M8.5 3.5 4 5.8 2.6 10.2l3.4 1.2V20.5h12V11.4l3.4-1.2L20 5.8l-4.5-2.3c-.6 1.6-1.9 2.6-3.5 2.6s-2.9-1-3.5-2.6Z',
    'M9.5 16.5h5',
  ],
  coat: [
    'M8.5 3.5 4.5 6v14.5H10l2-12 2 12h5.5V6l-4-2.5L12 8.5 8.5 3.5Z',
    'M4.5 13.5H8M16 13.5h3.5',
  ],
  dress: ['M9.5 3.5h5l-.8 5 4.3 12h-12l4.3-12-.8-5Z', 'M10.2 8.5h3.6'],
  bag: ['M5 9h14l-1.2 11.5H6.2L5 9Z', 'M9 9V7a3 3 0 0 1 6 0v2'],
}

export function iconTypeFor(category: Category, name = ''): IconType {
  switch (category) {
    case 'top':
      return /sudadera|hoodie|jersey|su[eé]ter|polar|chaleco/i.test(name) ? 'hoodie' : 'tee'
    case 'bottom':
      return 'pants'
    case 'shoes':
      return 'shoes'
    case 'outerwear':
      return 'coat'
    case 'dress':
      return 'dress'
    default:
      return 'bag'
  }
}

interface Props {
  category: Category
  name?: string
  size?: number
  strokeWidth?: number
  filled?: boolean
}

export function GarmentIcon({ category, name, size = 64, strokeWidth = 1.5, filled = false }: Props) {
  const type = iconTypeFor(category, name)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={filled ? '#71717A' : '#A1A1AA'}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {PATHS[type].map((d, i) => (
        <path key={i} d={d} fill={filled && i === 0 ? '#D4D4D8' : 'none'} />
      ))}
    </svg>
  )
}
