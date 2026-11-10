"""
Clima actual mediante Open-Meteo (gratuito, sin API key).
https://open-meteo.com/
"""

import requests
from django.core.cache import cache

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"

# Códigos WMO -> (descripción, icono)
WMO = {
    0: ("Despejado", "sun"),
    1: ("Mayormente despejado", "sun"),
    2: ("Parcialmente nublado", "cloud-sun"),
    3: ("Nublado", "cloud"),
    45: ("Niebla", "fog"),
    48: ("Niebla", "fog"),
    51: ("Llovizna", "drizzle"),
    53: ("Llovizna", "drizzle"),
    55: ("Llovizna", "drizzle"),
    61: ("Lluvia", "rain"),
    63: ("Lluvia", "rain"),
    65: ("Lluvia fuerte", "rain"),
    71: ("Nieve", "snow"),
    73: ("Nieve", "snow"),
    75: ("Nieve fuerte", "snow"),
    80: ("Chubascos", "rain"),
    81: ("Chubascos", "rain"),
    82: ("Chubascos fuertes", "rain"),
    95: ("Tormenta", "storm"),
    96: ("Tormenta", "storm"),
    99: ("Tormenta", "storm"),
}


class WeatherError(Exception):
    pass


def current_weather(lat: float, lon: float) -> dict:
    key = f"weather:{round(lat, 2)}:{round(lon, 2)}"
    cached = cache.get(key)
    if cached:
        return cached
    try:
        r = requests.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,apparent_temperature,weather_code,precipitation",
                "daily": "temperature_2m_max,temperature_2m_min",
                "forecast_days": 1,
                "timezone": "auto",
            },
            timeout=6,
        )
        r.raise_for_status()
        data = r.json()
    except requests.RequestException as exc:
        raise WeatherError(str(exc)) from exc

    cur = data.get("current", {})
    daily = data.get("daily", {})
    code = cur.get("weather_code", 0)
    desc, icon = WMO.get(code, ("Desconocido", "cloud"))
    result = {
        "temperature": cur.get("temperature_2m"),
        "feels_like": cur.get("apparent_temperature"),
        "precipitation": cur.get("precipitation"),
        "code": code,
        "description": desc,
        "icon": icon,
        "min": (daily.get("temperature_2m_min") or [None])[0],
        "max": (daily.get("temperature_2m_max") or [None])[0],
    }
    cache.set(key, result, 60 * 15)
    return result


def search_city(query: str) -> list[dict]:
    try:
        r = requests.get(
            GEOCODE_URL,
            params={"name": query, "count": 5, "language": "es", "format": "json"},
            timeout=6,
        )
        r.raise_for_status()
    except requests.RequestException as exc:
        raise WeatherError(str(exc)) from exc
    return [
        {
            "name": c.get("name"),
            "region": c.get("admin1", ""),
            "country": c.get("country", ""),
            "latitude": c.get("latitude"),
            "longitude": c.get("longitude"),
        }
        for c in r.json().get("results", []) or []
    ]
