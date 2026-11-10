/**
 * Procesado de la foto de una prenda en el navegador:
 *  1. Redimensiona (máx. 1024 px) para acelerar el recorte en móvil.
 *  2. Elimina el fondo con @imgly/background-removal (WebAssembly + ONNX, gratis).
 *     El modelo (~40 MB) se descarga la primera vez y queda en caché del navegador.
 */

const MAX_SIDE = 1024

export async function resizeImage(file: Blob, maxSide = MAX_SIDE): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), 'image/jpeg', 0.9),
  )
}

export type RemovalProgress = (stage: 'download' | 'process', ratio: number) => void

export async function removeImageBackground(
  image: Blob,
  onProgress?: RemovalProgress,
): Promise<{ blob: Blob; ms: number }> {
  const t0 = performance.now()
  // Import dinámico: la librería solo se descarga cuando se usa
  const { removeBackground } = await import('@imgly/background-removal')
  const blob = await removeBackground(image, {
    model: 'isnet_quint8', // el más ligero, pensado para móvil
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      if (!onProgress || !total) return
      onProgress(key.startsWith('fetch') ? 'download' : 'process', current / total)
    },
  })
  return { blob: await trimTransparent(blob), ms: Math.round(performance.now() - t0) }
}

/** Recorta los bordes transparentes y deja un pequeño margen, para que la prenda llene la tarjeta. */
async function trimTransparent(blob: Blob, marginRatio = 0.06): Promise<Blob> {
  const bmp = await createImageBitmap(blob)
  const { width, height } = bmp
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0)
  bmp.close()
  const { data } = ctx.getImageData(0, 0, width, height)
  let x0 = width,
    y0 = height,
    x1 = 0,
    y1 = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) return blob
  const side = Math.max(x1 - x0, y1 - y0)
  const pad = Math.round(side * marginRatio)
  const out = document.createElement('canvas')
  out.width = side + pad * 2
  out.height = side + pad * 2
  out
    .getContext('2d')!
    .drawImage(
      canvas,
      x0,
      y0,
      x1 - x0,
      y1 - y0,
      pad + (side - (x1 - x0)) / 2,
      pad + (side - (y1 - y0)) / 2,
      x1 - x0,
      y1 - y0,
    )
  return new Promise((resolve) => out.toBlob((b) => resolve(b ?? blob), 'image/png'))
}
