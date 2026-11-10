export type Category = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'accessory'
export type Occasion = 'casual' | 'work' | 'formal' | 'sport' | 'party'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Style = 'casual' | 'minimal' | 'classic' | 'street' | 'sporty'

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  city: string
  latitude: number | null
  longitude: number | null
  preferred_style: Style
  avatar: string | null
  date_joined: string
  stats: { garments: number; outfits: number; favorites: number }
}

export interface Garment {
  id: number
  name: string
  category: Category
  category_label: string
  color_hex: string
  color_name: string
  warmth: 1 | 2 | 3
  occasions: Occasion[]
  seasons: Season[]
  brand: string
  image: string | null
  times_worn: number
  last_worn_at: string | null
  outfits_count: number
  created_at: string
}

export interface Outfit {
  id: number
  name: string
  garments: Garment[]
  occasion: Occasion
  temperature: number | null
  score: number | null
  is_favorite: boolean
  times_worn: number
  last_worn_at: string | null
  worn_today: boolean
  created_at: string
}

export interface Weather {
  temperature: number | null
  feels_like: number | null
  precipitation: number | null
  code: number
  description: string
  icon: 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'
  min: number | null
  max: number | null
  city?: string
}

export interface Suggestion {
  score: number
  reasons: string[]
  garments: Garment[]
}

export interface GenerateResponse {
  temperature: number | null
  weather: Weather | null
  rule: string
  suggestions: Suggestion[]
  message: string | null
}

export interface City {
  name: string
  region: string
  country: string
  latitude: number
  longitude: number
}

export interface Stats {
  garments: number
  outfits: number
  favorites: number
  usage_ratio: number
  forgotten: number
  wears_last_30_days: number
  total_wears: number
  by_category: { category: Category; label: string; count: number }[]
  top_garments: Garment[]
  history: { date: string; outfit_id: number; outfit: string }[]
}
