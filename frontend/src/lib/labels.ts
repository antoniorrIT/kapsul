import type { Category, Occasion, Season, Style } from '../api/types'

/** Nombre corto (tarjeta de prenda y formulario): "Superior · Verano" */
export const CATEGORY_SHORT: Record<Category, string> = {
  top: 'Superior',
  bottom: 'Inferior',
  shoes: 'Calzado',
  outerwear: 'Abrigo',
  dress: 'Vestido',
  accessory: 'Accesorio',
}

/** Nombre largo (slot del generador): "Parte Superior" */
export const CATEGORY_LONG: Record<Category, string> = {
  top: 'Parte Superior',
  bottom: 'Parte Inferior',
  shoes: 'Calzado',
  outerwear: 'Abrigo',
  dress: 'Vestido / Mono',
  accessory: 'Accesorio',
}

/** Plural (filtros del armario): "Partes de arriba (14)" */
export const CATEGORY_PLURAL: Record<Category, string> = {
  top: 'Partes de arriba',
  bottom: 'Pantalones',
  shoes: 'Calzado',
  outerwear: 'Abrigos',
  dress: 'Vestidos',
  accessory: 'Accesorios',
}

export const CATEGORY_ORDER: Category[] = ['top', 'bottom', 'shoes', 'outerwear', 'dress', 'accessory']

/** Orden en el que se muestran las prendas de un look (de arriba abajo) */
export const SLOT_ORDER: Category[] = ['top', 'dress', 'outerwear', 'bottom', 'shoes', 'accessory']

export const OCCASION_LABEL: Record<Occasion, string> = {
  casual: 'Casual',
  work: 'Trabajo',
  formal: 'Formal',
  sport: 'Deporte',
  party: 'Fiesta',
}
export const OCCASIONS: Occasion[] = ['casual', 'formal', 'sport', 'work', 'party']

export const STYLE_LABEL: Record<Style, string> = {
  casual: 'Casual',
  minimal: 'Minimalista',
  classic: 'Clásico',
  street: 'Urbano',
  sporty: 'Deportivo',
}

export const SEASON_LABEL: Record<Season, string> = {
  spring: 'Primavera',
  summer: 'Verano',
  autumn: 'Otoño',
  winter: 'Invierno',
}

/** Opciones de temporada del formulario (Figma: Añadir Prenda) */
export const SEASON_PRESETS: { id: string; label: string; seasons: Season[] }[] = [
  { id: 'summer', label: 'Verano', seasons: ['summer'] },
  { id: 'winter', label: 'Invierno', seasons: ['winter'] },
  { id: 'mid', label: 'Otoño / Primavera', seasons: ['spring', 'autumn'] },
  { id: 'all', label: 'Todo el año', seasons: ['spring', 'summer', 'autumn', 'winter'] },
]

export function presetFor(seasons: Season[]): string {
  const key = [...seasons].sort().join(',')
  if (seasons.length === 0) return 'all'
  return SEASON_PRESETS.find((p) => [...p.seasons].sort().join(',') === key)?.id ?? 'all'
}

export function seasonLabel(seasons: Season[]): string {
  if (seasons.length === 0 || seasons.length === 4) return 'Todo el año'
  const preset = SEASON_PRESETS.find((p) => p.id === presetFor(seasons))
  if (preset && preset.id !== 'all') return preset.label
  return seasons.map((s) => SEASON_LABEL[s]).join(' / ')
}

/** Estación actual (hemisferio norte) */
export function currentSeason(date = new Date()): Season {
  const m = date.getMonth()
  if (m === 11 || m <= 1) return 'winter'
  if (m <= 4) return 'spring'
  if (m <= 7) return 'summer'
  return 'autumn'
}

/**
 * Abrigo estimado a partir de la categoría y la temporada.
 * El formulario de Figma no pide este dato, así que se deduce.
 */
export function inferWarmth(category: Category, seasons: Season[]): 1 | 2 | 3 {
  const only = (s: Season) => seasons.length === 1 && seasons[0] === s
  if (only('summer')) return 1
  if (only('winter')) return 3
  if (category === 'outerwear') return seasons.includes('winter') ? 3 : 2
  return 2
}

export function shortDate(iso: string): string {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  }).replace('.', '')
}
