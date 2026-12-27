import { useEffect, useRef, useState } from 'react'
import { QUOTE_KEYS } from '../../data/story'
import { useStore } from '../../store'
import Seal from './Seal'

export default function SplashScreen({ boot, onDone }: { boot: (step: () => void) => Promise<void>; onDone: () => void }) {
  const { t } = useStore()
  const [done, setDone] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [quote] = useState(() => QUOTE_KEYS[Math.floor(Math.random() * QUOTE_KEYS.length)])
  const started = useRef(false)
  const percent = Math.round((done / 3) * 100)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void boot(() => setDone((n) => n + 1))
  }, [boot])

  useEffect(() => {
    if (percent < 100) return
    const fade = setTimeout(() => setLeaving(true), 1100)
    const go = setTimeout(onDone, 1600)
    return () => {
      clearTimeout(fade)
      clearTimeout(go)
    }
  }, [percent, onDone])

  return (
    <div className={`relative flex h-full flex-col items-center justify-center gap-8 overflow-hidden bg-splash px-8 text-paper transition-opacity duration-500 ${leaving ? 'opacity-0' : ''}`}>
      {['top-[8%] -left-1/4', 'top-[62%] left-1/4', 'top-[34%] left-1/3'].map((pos, i) => (
        <div key={pos} aria-hidden className={`animate-drift pointer-events-none absolute ${pos} h-40 w-full rounded-full bg-jade-2/35 blur-3xl`} style={{ animationDuration: `${18 + i * 9}s` }} />
      ))}
      <Seal className="animate-ink relative size-44" />
      <div className="relative w-full" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="flex items-center">
          <span className="h-7 w-2.5 rounded bg-gold-2" />
          <div className="h-5 flex-1 overflow-hidden border-y border-gold bg-ink/40">
            <div
              className="h-full transition-[width] duration-500"
              style={{ width: `${percent}%`, background: 'repeating-linear-gradient(90deg,#c5a265 0 7px,#8f6f36 7px 8px)' }}
            />
          </div>
          <span className="h-7 w-2.5 rounded bg-gold-2" />
        </div>
        <p className="mt-2 text-center text-sm tabular-nums text-gold">{percent}%</p>
      </div>
      <p className="relative min-h-12 text-center font-serif text-sm leading-relaxed text-paper/85 italic">{t(quote)}</p>
    </div>
  )
}
