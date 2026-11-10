/** Color Swatch (Figma) — 36 × 36 · círculo 28 · Selected = anillo blanco 2 px */
interface SwatchProps {
  hex: string
  name: string
  selected: boolean
  onSelect: () => void
}

export function ColorSwatch({ hex, name, selected, onSelect }: SwatchProps) {
  return (
    <button
      type="button"
      className={`swatch${selected ? ' is-selected' : ''}`}
      onClick={onSelect}
      aria-label={name}
      aria-pressed={selected}
      title={name}
    >
      <span style={{ background: hex }} />
    </button>
  )
}

/** Etiqueta de color "● Negro" usada en el slot del generador */
export function ColorChip({ hex, name }: { hex: string; name: string }) {
  return (
    <span className="color-chip">
      <span className="color-chip__dot" style={{ background: hex }} />
      {name || hex}
    </span>
  )
}
