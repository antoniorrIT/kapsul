/**
 * Paleta de colores de prenda y detección del color predominante de una foto.
 */

export interface Swatch {
  name: string
  hex: string
}

// Los 5 primeros son los del diseño de Figma (Añadir Prenda)
export const PALETTE: Swatch[] = [
  { name: 'Negro', hex: '#111111' },
  { name: 'Gris', hex: '#6B7280' },
  { name: 'Blanco', hex: '#F5F5F5' },
  { name: 'Azul marino', hex: '#1E3A8A' },
  { name: 'Beige', hex: '#D4B896' },
  { name: 'Marrón', hex: '#7C4A2D' },
  { name: 'Azul', hex: '#3B82F6' },
  { name: 'Verde', hex: '#4D7C4A' },
  { name: 'Rojo', hex: '#C0392B' },
  { name: 'Burdeos', hex: '#6D1A2B' },
  { name: 'Rosa', hex: '#F2A7B8' },
  { name: 'Amarillo', hex: '#E9C46A' },
]

type RGB = [number, number, number]

function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}

// sRGB -> CIELAB (para medir distancias de color "perceptuales")
function rgbToLab([r, g, b]: RGB): RGB {
  const lin = (c: number) => {
    const v = c / 255
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92
  }
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}

export function nearestSwatch(rgb: RGB): Swatch {
  const lab = rgbToLab(rgb)
  let best = PALETTE[0]
  let bestD = Infinity
  for (const s of PALETTE) {
    const l2 = rgbToLab(hexToRgb(s.hex))
    const d = (lab[0] - l2[0]) ** 2 + (lab[1] - l2[1]) ** 2 + (lab[2] - l2[2]) ** 2
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  return best
}

export function swatchByHex(hex: string): Swatch | undefined {
  return PALETTE.find((s) => s.hex.toLowerCase() === hex.toLowerCase())
}

/**
 * Calcula el color predominante de una imagen.
 * Si la imagen tiene transparencia (fondo eliminado) solo cuenta los píxeles opacos;
 * si no, usa la zona central.
 */
export async function dominantColor(blob: Blob): Promise<RGB> {
  const bmp = await createImageBitmap(blob)
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0, size, size)
  bmp.close()
  const { data } = ctx.getImageData(0, 0, size, size)

  let transparent = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparent++
  const useAlpha = transparent > (size * size) / 10

  // Cuantiza a 4 bits por canal y busca el "cubo" más frecuente
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!useAlpha && (x < size * 0.25 || x > size * 0.75 || y < size * 0.25 || y > size * 0.75))
        continue
      const i = (y * size + x) * 4
      if (useAlpha && data[i + 3] < 200) continue
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
      bucket.n++
      bucket.r += r
      bucket.g += g
      bucket.b += b
      buckets.set(key, bucket)
    }
  }
  let top = { n: 0, r: 0, g: 0, b: 0 }
  for (const b of buckets.values()) if (b.n > top.n) top = b
  if (!top.n) return [128, 128, 128]
  return [top.r / top.n, top.g / top.n, top.b / top.n].map(Math.round) as RGB
}
