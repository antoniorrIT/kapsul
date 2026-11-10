import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Filter Pill (Figma) — alto 32 · Surface/Card · borde Surface/Border · radio 100 */
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  icon?: ReactNode
}

export function Pill({ active = false, icon, children, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`pill${active ? ' is-active' : ''} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
