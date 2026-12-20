import { createDateInputController } from '@ui-sdk/react/date-input'
import { useId, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel'

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`

/** Tomorrow at nine, and the next Monday at nine. */
const at = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(9, 0, 0, 0)
  return iso(d)
}
const lang = () => document.documentElement.lang || undefined
const nextMonday = () => (8 - new Date().getDay()) % 7 || 7


// Flick a reel: it glides on and lands on an entry. Drag the year past its end and it stretches
// back. The buttons set the value through UI SDK's controller and the reels turn to it, one after
// another; the orange and the green are tinted glass, the middle one clear. The band across the
// reels is a flat fill, not glass, and nothing is drawn behind them. The reels, the buttons and the
// line under them speak the page's language.
export default function Demo() {
  const label = useId()
  const [send] = useState(createDateInputController)
  const [value, setValue] = useState<string | null>(null)
  // Set once a reel has come to rest, so only in the browser.
  const when = value ? new Date(value) : null
  return (
    <div className="flex h-[26rem] w-full max-w-xl flex-col items-center justify-center gap-5">
      <span id={label} className="sr-only">
        Data de exemplo
      </span>
      <GlassDateReel aria-labelledby={label} controller={send} defaultValue={at(1)} minuteStep={5} onValueChange={setValue} />
      <div className="flex flex-wrap justify-center gap-2">
        <GlassButton size="sm" material="tinted" className="bg-orange-500 text-white" onClick={() => send.setValue(at(0).slice(0, 11) + pad(Math.min(23, new Date().getHours() + 1)) + ':00')}>
          Em uma hora
        </GlassButton>
        <GlassButton size="sm" onClick={() => send.setValue(at(1))}>
          Amanhã, 9h
        </GlassButton>
        <GlassButton size="sm" material="tinted" className="bg-purple-600 text-white" onClick={() => send.setValue(at(nextMonday()))}>
          Segunda, 9h
        </GlassButton>
      </div>
      <p aria-live="polite" className="h-5 text-sm text-neutral-500 tabular-nums dark:text-neutral-400">
        {when ? when.toLocaleString(lang(), { weekday: 'long', month: 'long', day: 'numeric', hour: lang() === 'tr' ? '2-digit' : 'numeric', minute: '2-digit' }) : ''}
      </p>
    </div>
  )
}
