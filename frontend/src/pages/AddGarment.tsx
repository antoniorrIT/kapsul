import { Camera, Check, ImagePlus, LoaderCircle, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { garmentsApi } from '../api/endpoints'
import type { Category } from '../api/types'
import { ColorSwatch } from '../components/ColorSwatch'
import { Sheet } from '../components/Sheet'
import { GarmentIcon } from '../components/GarmentIcon'
import { Pill } from '../components/Pill'
import { toast } from '../components/Toast'
import { PALETTE, dominantColor, nearestSwatch, swatchByHex, type Swatch } from '../lib/color'
import { removeImageBackground, resizeImage } from '../lib/image'
import { CATEGORY_SHORT, SEASON_PRESETS, inferWarmth, presetFor } from '../lib/labels'
import './pages.css'

const CATEGORIES: Category[] = ['top', 'bottom', 'shoes', 'outerwear', 'dress', 'accessory']

type PhotoStatus = 'empty' | 'removing' | 'done' | 'failed' | 'remote'

/** Figma: Screen / Añadir Prenda (también sirve para editar) */
export default function AddGarment() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  const [photo, setPhoto] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<PhotoStatus>('empty')
  const [progress, setProgress] = useState<string>('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState<Category>('top')
  const [color, setColor] = useState<Swatch>(PALETTE[0])
  const [colorTouched, setColorTouched] = useState(false)
  const [season, setSeason] = useState('all')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [outfitsCount, setOutfitsCount] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Modo edición: carga la prenda
  useEffect(() => {
    if (!id) return
    garmentsApi
      .get(Number(id))
      .then((g) => {
        setName(g.name)
        setOutfitsCount(g.outfits_count ?? 0)
        setCategory(g.category)
        setColor(swatchByHex(g.color_hex) ?? { name: g.color_name || g.color_hex, hex: g.color_hex })
        setColorTouched(true)
        setSeason(presetFor(g.seasons))
        if (g.image) {
          setPreviewUrl(g.image)
          setStatus('remote')
        }
      })
      .catch(() => navigate('/', { replace: true }))
  }, [id, navigate])

  // Libera las URLs de objeto creadas para la vista previa
  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    let resized: Blob | null = null
    try {
      resized = await resizeImage(file)
      setPhoto(resized)
      setPreviewUrl(URL.createObjectURL(resized))
      setStatus('removing')
      setProgress('Preparando…')
      const { blob, ms } = await removeImageBackground(resized, (stage, ratio) =>
        setProgress(
          stage === 'download'
            ? `Descargando modelo… ${Math.round(ratio * 100)}%`
            : 'Eliminando fondo…',
        ),
      )
      setPhoto(blob)
      setPreviewUrl(URL.createObjectURL(blob))
      setStatus('done')
      console.info(`[Kapsul] Fondo eliminado en ${ms} ms`)
      if (!colorTouched) {
        const rgb = await dominantColor(blob)
        setColor(nearestSwatch(rgb))
      }
    } catch (e) {
      console.error(e)
      setStatus('failed')
      toast('No se pudo eliminar el fondo; se usará la foto original')
      if (!colorTouched && resized) setColor(nearestSwatch(await dominantColor(resized)))
    }
  }

  function reset() {
    setPhoto(null)
    setPreviewUrl(null)
    setStatus('empty')
    setName('')
    setCategory('top')
    setColor(PALETTE[0])
    setColorTouched(false)
    setSeason('all')
    setError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Ponle un nombre a la prenda.')
      return
    }
    setSaving(true)
    setError(null)
    const seasons = SEASON_PRESETS.find((p) => p.id === season)?.seasons ?? []
    const data = new FormData()
    data.set('name', name.trim())
    data.set('category', category)
    data.set('color_hex', color.hex)
    data.set('color_name', color.name)
    data.set('warmth', String(inferWarmth(category, seasons)))
    data.set('seasons', seasons.join(','))
    if (photo) {
      const ext = photo.type === 'image/png' ? 'png' : 'jpg'
      data.set('image', photo, `prenda.${ext}`)
    }
    try {
      if (editing) await garmentsApi.update(Number(id), data)
      else await garmentsApi.create(data)
      toast(editing ? 'Prenda actualizada' : 'Guardada en tu armario')
      navigate('/', { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!id) return
    setDeleting(true)
    try {
      await garmentsApi.remove(Number(id))
      toast('Prenda eliminada de tu armario')
      navigate('/', { replace: true })
    } catch (err) {
      setDeleting(false)
      setDeleteOpen(false)
      setError((err as Error).message)
    }
  }

  const busy = status === 'removing'

  return (
    <form className="app app--form" onSubmit={onSubmit}>
      <header className="form-head">
        <button
          type="button"
          className="icon-btn"
          onClick={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
          aria-label="Cerrar"
        >
          <X size={18} />
        </button>
        <h1 className="form-head__title">{editing ? 'Editar Prenda' : 'Nueva Prenda'}</h1>
        {editing ? (
          <button
            type="button"
            className="icon-btn icon-btn--danger form-head__action"
            onClick={() => setDeleteOpen(true)}
            aria-label="Eliminar prenda"
          >
            <Trash2 size={18} />
          </button>
        ) : (
          <button type="button" className="btn-text" onClick={reset}>
            Limpiar
          </button>
        )}
      </header>

      <div className="photo-box">
        {previewUrl ? (
          <img src={previewUrl} alt="Vista previa de la prenda" className={busy ? 'is-busy' : ''} />
        ) : (
          <button type="button" className="photo-box__empty" onClick={() => cameraInput.current?.click()}>
            <GarmentIcon category={category} size={96} filled />
            <span>Hacer foto</span>
          </button>
        )}
        {busy && (
          <div className="photo-box__overlay">
            <LoaderCircle size={28} className="spin" />
            <span>{progress}</span>
          </div>
        )}
        {status === 'done' && (
          <span className="badge-success">
            <Check size={14} strokeWidth={2.5} /> Fondo eliminado
          </span>
        )}
      </div>

      <div className="photo-actions">
        <button type="button" className="btn-text" onClick={() => cameraInput.current?.click()} disabled={busy}>
          <Camera size={18} /> {previewUrl ? 'Volver a tomar foto' : 'Hacer foto'}
        </button>
        <button type="button" className="btn-text" onClick={() => galleryInput.current?.click()} disabled={busy}>
          <ImagePlus size={18} /> Galería
        </button>
      </div>
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <label className="field">
        <span className="field__label">Nombre</span>
        <input
          className="input"
          value={name}
          maxLength={80}
          placeholder="Ej. Sudadera Capucha Gris"
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <fieldset className="field">
        <legend className="field__label">Categoría</legend>
        <div className="pill-wrap">
          {CATEGORIES.map((c) => (
            <Pill key={c} active={category === c} onClick={() => setCategory(c)}>
              {CATEGORY_SHORT[c]}
            </Pill>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field__label">
          Color predominante <span className="muted">· {color.name}</span>
        </legend>
        <div className="swatch-row">
          {PALETTE.map((s) => (
            <ColorSwatch
              key={s.hex}
              hex={s.hex}
              name={s.name}
              selected={color.hex === s.hex}
              onSelect={() => {
                setColor(s)
                setColorTouched(true)
              }}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field__label">Temporada</legend>
        <div className="pill-wrap">
          {SEASON_PRESETS.map((p) => (
            <Pill key={p.id} active={season === p.id} onClick={() => setSeason(p.id)}>
              {p.label}
            </Pill>
          ))}
        </div>
      </fieldset>

      {error && <p className="form-error">{error}</p>}

      {editing && (
        <button
          type="button"
          className="btn-secondary btn-danger delete-btn"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 size={18} /> Eliminar prenda
        </button>
      )}

      <Sheet open={deleteOpen} title="¿Eliminar esta prenda?" onClose={() => setDeleteOpen(false)}>
        <p className="muted t-body" style={{ marginBottom: 20 }}>
          «{name || 'Esta prenda'}» desaparecerá de tu armario y ya no se usará en el generador.
          {outfitsCount > 0 &&
            (outfitsCount === 1
              ? ' Está en 1 look guardado: si se queda con menos de 2 prendas, también se eliminará.'
              : ` Está en ${outfitsCount} looks guardados: los que se queden con menos de 2 prendas también se eliminarán.`)}
        </p>
        <div className="sheet-actions">
          <button type="button" className="btn-secondary" onClick={() => setDeleteOpen(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-primary btn-primary--danger"
            onClick={onDelete}
            disabled={deleting}
          >
            {deleting ? <LoaderCircle size={18} className="spin" /> : <Trash2 size={18} />}
            Eliminar
          </button>
        </div>
      </Sheet>

      <footer className="sticky-footer">
        <button type="submit" className="btn-primary btn-primary--lg" disabled={saving || busy}>
          {saving ? <LoaderCircle size={20} className="spin" /> : <Check size={22} strokeWidth={2.5} />}
          {editing ? 'Guardar cambios' : 'Guardar en mi Armario'}
        </button>
      </footer>
    </form>
  )
}
