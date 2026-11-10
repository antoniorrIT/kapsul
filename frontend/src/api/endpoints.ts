import { api } from './client'
import type {
  Category,
  City,
  Garment,
  GenerateResponse,
  Occasion,
  Outfit,
  Stats,
  User,
  Weather,
} from './types'

interface AuthResponse {
  access: string
  refresh: string
  user?: User
}

export const authApi = {
  login: (email: string, password: string) =>
    api<AuthResponse>('/auth/login/', { method: 'POST', body: { email, password }, auth: false }),
  register: (first_name: string, email: string, password: string) =>
    api<AuthResponse>('/auth/register/', {
      method: 'POST',
      body: { first_name, email, password },
      auth: false,
    }),
  me: () => api<User>('/auth/me/'),
  update: (data: Partial<User>) => api<User>('/auth/me/', { method: 'PATCH', body: data }),
  remove: () => api<void>('/auth/me/', { method: 'DELETE' }),
  changePassword: (current_password: string, new_password: string) =>
    api<void>('/auth/me/password/', { method: 'POST', body: { current_password, new_password } }),
}

export const garmentsApi = {
  list: (params: { category?: Category; search?: string } = {}) => {
    const q = new URLSearchParams()
    if (params.category) q.set('category', params.category)
    if (params.search) q.set('search', params.search)
    const qs = q.toString()
    return api<Garment[]>(`/wardrobe/garments/${qs ? `?${qs}` : ''}`)
  },
  get: (id: number) => api<Garment>(`/wardrobe/garments/${id}/`),
  create: (data: FormData) => api<Garment>('/wardrobe/garments/', { method: 'POST', body: data }),
  update: (id: number, data: FormData) =>
    api<Garment>(`/wardrobe/garments/${id}/`, { method: 'PATCH', body: data }),
  remove: (id: number) => api<void>(`/wardrobe/garments/${id}/`, { method: 'DELETE' }),
}

export const outfitsApi = {
  list: (favorite = false) => api<Outfit[]>(`/outfits/${favorite ? '?favorite=1' : ''}`),
  create: (data: { name: string; garment_ids: number[]; occasion: Occasion; temperature: number | null; score?: number; is_favorite?: boolean }) =>
    api<Outfit>('/outfits/', { method: 'POST', body: data }),
  remove: (id: number) => api<void>(`/outfits/${id}/`, { method: 'DELETE' }),
  toggleFavorite: (id: number) => api<Outfit>(`/outfits/${id}/favorite/`, { method: 'POST' }),
  wear: (id: number) => api<Outfit>(`/outfits/${id}/wear/`, { method: 'POST' }),
  generate: (body: {
    occasion?: Occasion
    temperature?: number | null
    count?: number
    locked_ids?: number[]
    exclude_ids?: number[]
  }) => api<GenerateResponse>('/outfits/generate/', { method: 'POST', body }),
}

export const miscApi = {
  weather: () => api<Weather>('/weather/'),
  cities: (q: string) => api<City[]>(`/cities/?q=${encodeURIComponent(q)}`),
  stats: () => api<Stats>('/stats/'),
}
