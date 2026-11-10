import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

type Listener = (msg: string) => void
const listeners = new Set<Listener>()

/** Muestra un aviso breve en la parte inferior. */
export function toast(message: string) {
  listeners.forEach((l) => l(message))
}

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const listener: Listener = (m) => {
      setMsg(m)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMsg(null), 2400)
    }
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {msg && (
        <div className="toast">
          <Check size={16} /> {msg}
        </div>
      )}
    </div>
  )
}
