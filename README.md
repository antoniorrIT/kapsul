# Kapsul — Tu armario, inteligente

Proyecto intermodular 2º DAW · Antonio José Rodríguez Ruiz

Aplicación web móvil (PWA) para digitalizar el armario, generar outfits según el clima y
guardar looks favoritos. Versión 0.1 (MVP del H1).

| Capa | Tecnología (todo gratuito) |
|---|---|
| Frontend | React 19 + Vite + TypeScript · PWA instalable · Inter · lucide-react |
| Backend | Python 3.12 · Django 5.2 · Django REST Framework · JWT (simplejwt) |
| Base de datos | PostgreSQL 17 |
| Recorte de fondo | `@imgly/background-removal` (WebAssembly en el navegador) |
| Clima | [Open-Meteo](https://open-meteo.com) (sin API key) |

## Estructura

```
kapsul/
├── backend/                 Django
│   ├── config/              settings, urls
│   └── apps/
│       ├── accounts/        Usuario (login con email), perfil, contraseña
│       ├── wardrobe/        Prendas (Garment) + comando seed_demo
│       └── outfits/         Looks, historial, generador, clima, métricas
│           ├── generator.py   ← algoritmo de combinación
│           └── weather.py     ← Open-Meteo
└── frontend/                React
    └── src/
        ├── api/             cliente HTTP con JWT y tipos
        ├── components/      Design System (Figma: Atoms/Showcase)
        ├── pages/           Armario, Añadir prenda, Generador, Favoritos, Ajustes, Login
        └── lib/             colores, recorte de fondo, etiquetas
```

## Puesta en marcha

### 1. Base de datos (PostgreSQL)

```bash
brew install postgresql@17
brew services start postgresql@17
psql -d postgres -c "CREATE ROLE kapsul WITH LOGIN PASSWORD 'kapsul' CREATEDB;"
createdb -O kapsul kapsul
```

### 2. Backend

```bash
cd backend
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env              # y cambia DJANGO_SECRET_KEY
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo          # usuario demo@kapsul.app / Kapsul2026!
.venv/bin/python manage.py createsuperuser    # opcional, para /admin
.venv/bin/python manage.py runserver 0.0.0.0:8000
```

Tests: `.venv/bin/python manage.py test apps`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173. Vite redirige `/api` y `/media` a Django (puerto 8000).

**Probar en el móvil:** conecta el móvil a la misma Wi-Fi y abre `http://<IP-del-Mac>:5173`
(la IP aparece en la consola de Vite como *Network*). La cámara y el GPS del navegador
requieren HTTPS fuera de `localhost`; en local se puede usar "Galería" para subir fotos y
buscar la ciudad a mano.

## Despliegue en Vercel (gratuito)

Producción: **https://kapsul-olive.vercel.app** — un único proyecto de Vercel con dos
*services* (`vercel.json`): `frontend` (Vite) y `backend` (Django). `/api/*` va a Django y el
resto al frontend. Funciones en `fra1` (Frankfurt), junto a la base de datos.

| Recurso | Servicio gratuito |
|---|---|
| Base de datos | Neon Postgres (plan `free_v3`, Frankfurt) vía Vercel Marketplace → `DATABASE_URL` |
| Fotos de prendas | Vercel Blob `kapsul-fotos` (público) → `BLOB_READ_WRITE_TOKEN` |
| Clave de Django | Variable cifrada `DJANGO_SECRET_KEY` |

En cada build, `backend/pyproject.toml` (`[tool.vercel.scripts] build`) ejecuta
`migrate`, `seed_demo --if-missing` y `collectstatic` desde los servidores de Vercel.
Las dependencias de Python se instalan desde `backend/uv.lock` (regenerar con `uv lock`
si cambias `pyproject.toml`).

```bash
vercel deploy --prod     # desde kapsul/
```

> Las fotos en producción se guardan en un store **público**: las URLs llevan un sufijo
> aleatorio y no se listan, pero cualquiera con el enlace puede verlas.

## API REST

Todas las rutas (salvo registro/login) requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register/` | Registro `{first_name, email, password}` → tokens |
| POST | `/api/auth/login/` | Login `{email, password}` → `{access, refresh}` |
| POST | `/api/auth/refresh/` | Renueva el access token |
| GET/PATCH/DELETE | `/api/auth/me/` | Perfil (nombre, ciudad, coordenadas, estilo) |
| POST | `/api/auth/me/password/` | Cambiar contraseña |
| GET/POST | `/api/wardrobe/garments/` | Listar (`?category=&search=`) / crear prenda (multipart) |
| GET/PATCH/DELETE | `/api/wardrobe/garments/{id}/` | Detalle / editar / borrar |
| GET | `/api/wardrobe/choices/` | Opciones de categorías, ocasiones, temporadas |
| POST | `/api/outfits/generate/` | Genera sugerencias `{occasion, temperature?, locked_ids?, exclude_ids?, count?}` |
| GET/POST | `/api/outfits/` | Looks guardados (`?favorite=1`) |
| POST | `/api/outfits/{id}/favorite/` | Marcar / desmarcar favorito |
| POST | `/api/outfits/{id}/wear/` | "Marcar como puesto hoy" (suma usos a las prendas) |
| GET | `/api/weather/` | Clima actual en la ubicación del usuario |
| GET | `/api/cities/?q=` | Buscador de ciudades |
| GET | `/api/stats/` | Métricas del armario |

## Generador de outfits (v1)

`backend/apps/outfits/generator.py` crea combinaciones aleatorias y las puntúa:

- **Estructura:** parte de arriba + parte de abajo (o vestido) + calzado + abrigo según el clima.
- **Capas por temperatura:** ≥24 °C sin abrigo · 16–24 °C capa opcional · 8–16 °C capa
  recomendada · <8 °C abrigo obligatorio.
- **Color:** los neutros (negro, blanco, gris, beige, marino) combinan con todo; entre colores
  se aceptan análogos, complementarios y triádicos; máximo 2 colores de acento.
- **Prendas olvidadas:** bonus a las prendas menos usadas o que llevan tiempo sin ponerse.
- **Candado / cambiar:** las prendas bloqueadas se mantienen; ↻ cambia solo esa prenda.

Puntuación = 45 % color + 30 % adecuación al clima + 15 % prendas olvidadas + 10 % azar.

## Recorte de fondo (duda técnica del H1)

Se hace en el navegador con `@imgly/background-removal` (modelo `isnet_quint8`, el más
ligero). La primera vez descarga el modelo (~40 MB, queda en caché). La foto se reduce a
1024 px antes de procesarla. Luego se recorta el borde transparente y se calcula el color
predominante para preseleccionar el color de la prenda.

Medido en un Chromium headless de escritorio: unos 8 s la primera vez, contando la descarga
del modelo. **Pendiente:** medir en un móvil real. Para acelerarlo se podría activar el
*cross-origin isolation* (cabeceras COOP/COEP) y así usar WebAssembly multihilo.

Licencia de la librería: AGPL-3.0, válida para este proyecto académico. Si la app se
comercializara, habría que cambiar de librería o comprar una licencia, o hacer el recorte en
el backend con `rembg` (MIT).

## Pendiente para siguientes versiones

- Pantalla de Ajustes: diseñada siguiendo el Design System, a falta del diseño final en Figma.
- Planificador semanal de outfits.
- Ocasiones por prenda en el formulario (el modelo ya las soporta).
- Despliegue (p. ej. Render/Railway para Django + Neon para PostgreSQL + Vercel/Netlify para el frontend).
