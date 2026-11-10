import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  MapPin,
  Sun,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Weather } from '../api/types'

const ICONS = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
}

interface Props {
  weather: Weather | null
  hasLocation: boolean
}

/** Píldora "☀ 21°C · Despejado" */
export function WeatherPill({ weather, hasLocation }: Props) {
  if (!hasLocation) {
    return (
      <Link to="/ajustes?editar=ubicacion" className="pill pill--outline">
        <MapPin size={16} aria-hidden="true" /> Añadir ciudad
      </Link>
    )
  }
  if (!weather || weather.temperature == null) {
    return <span className="pill pill--outline pill--loading">Cargando clima…</span>
  }
  const Icon = ICONS[weather.icon] ?? Sun
  return (
    <span className="pill pill--outline" title={weather.city || undefined}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      {Math.round(weather.temperature)}°C · {weather.description}
    </span>
  )
}
