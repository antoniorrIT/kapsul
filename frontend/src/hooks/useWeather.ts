import { useEffect, useState } from 'react'
import { miscApi } from '../api/endpoints'
import type { Weather } from '../api/types'
import { useAuth } from '../auth/AuthContext'

// Caché en memoria compartida entre pantallas (15 min)
let cache: { key: string; at: number; data: Weather } | null = null
const TTL = 15 * 60 * 1000

export function useWeather() {
  const { user } = useAuth()
  const key = `${user?.latitude},${user?.longitude}`
  const hasLocation = user?.latitude != null && user?.longitude != null
  const fresh = cache && cache.key === key && Date.now() - cache.at < TTL ? cache.data : null
  const [weather, setWeather] = useState<Weather | null>(fresh)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!hasLocation) {
      setWeather(null)
      return
    }
    if (cache && cache.key === key && Date.now() - cache.at < TTL) {
      setWeather(cache.data)
      return
    }
    let cancelled = false
    miscApi
      .weather()
      .then((data) => {
        cache = { key, at: Date.now(), data }
        if (!cancelled) setWeather(data)
      })
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [key, hasLocation])

  return { weather, hasLocation, error }
}
