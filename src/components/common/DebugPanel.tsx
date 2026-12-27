import { Bug } from 'lucide-react'
import { useState } from 'react'
import { DAYS_PER_YEAR, DEADLINE_YEAR } from '../../data/config'
import { MAX_LAYER } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { living, needOf } from '../../systems/tick'

/** Chỉ tồn tại ở bản dev (MainLayout bọc bằng import.meta.env.DEV) */
export default function DebugPanel({ onAway }: { onAway: () => void }) {
  const { t, game, update } = useStore()
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState('master')
  const list = living(game!)
  const button = 'min-h-9 rounded border border-gold px-2 text-left'
  return (
    <div className="absolute right-1 bottom-24 z-[58] flex flex-col items-end gap-1 text-xs text-paper">
      {open && (
        <div className="grid w-56 gap-1 rounded-lg bg-ink/95 p-2">
          <button
            type="button"
            className={button}
            data-testid="debug-peak"
            onClick={() =>
              update((g) => {
                const m = g.disciples.find((d) => d.isMaster)!
                m.layer = MAX_LAYER
                m.cultivation = needOf(g, m.realm, MAX_LAYER)
                m.hp = 100
              })
            }
          >
            {t('debug.peak')}
          </button>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="min-h-9 rounded bg-paper text-ink" data-testid="debug-target">
            {list.map((d) => (
              <option key={d.id} value={d.id}>{discipleName(t, d)}</option>
            ))}
          </select>
          <button
            type="button"
            className={button}
            data-testid="debug-age"
            onClick={() =>
              update((g) => {
                const d = g.disciples.find((x) => x.id === target) ?? g.disciples[0]
                d.age = d.lifespan - 0.1
              })
            }
          >
            {t('debug.age')}
          </button>
          <button
            type="button"
            className={button}
            data-testid="debug-offline"
            onClick={() => {
              update((g) => {
                g.lastSavedAt = Date.now() - 2 * 3600_000
              })
              onAway()
            }}
          >
            {t('debug.offline')}
          </button>
          <button
            type="button"
            className={button}
            data-testid="debug-year99"
            onClick={() =>
              update((g) => {
                g.days = (DEADLINE_YEAR - 2) * DAYS_PER_YEAR + 10 * 30
              })
            }
          >
            {t('debug.year99')}
          </button>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-label={t('debug.title')} className="grid size-9 place-items-center rounded-full bg-ink/70" data-testid="debug">
        <Bug className="size-4" />
      </button>
    </div>
  )
}
