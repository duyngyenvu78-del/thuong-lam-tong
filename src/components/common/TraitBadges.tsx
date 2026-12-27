import { useState } from 'react'
import { FX, isGood, type TraitId } from '../../data/traits'
import { discipleName, useStore } from '../../store'
import type { GoodTrait, Named, TFunction } from '../../types/game'

const pct = (v: number) => Math.round(v * 100)
const PARAMS: Record<TraitId, Record<string, number>> = {
  ironHeart: { a: pct(FX.ironResist), b: pct(FX.ironTrial) },
  pillSage: { a: pct(FX.pillSage) },
  merchant: { a: pct(FX.merchantDiscount) },
  lucky: { a: pct(FX.lucky) },
  swordHeart: { a: pct(FX.sword) },
  longevity: { a: pct(FX.longevity) },
  keen: { a: pct(FX.keen) },
  honest: { a: pct(FX.honest) },
  sleepy: { a: pct(FX.sleepySlow), b: pct(FX.sleepyHeal) },
  proud: {},
  heavyHand: { a: pct(FX.heavyPill), b: pct(FX.heavyBoss) },
  greedy: { a: pct(FX.greedy) },
  restless: { a: pct(FX.restless) },
  frail: { a: pct(FX.frail) },
}
export const traitEffect = (t: TFunction, id: TraitId) => t(`trait.${id}.desc`, PARAMS[id])

export const traitTone = (id: TraitId) => (isGood(id) ? 'border-jade bg-jade/10 text-jade' : 'border-cinnabar bg-cinnabar/10 text-cinnabar')

interface Props {
  traits: readonly TraitId[]
  inherited?: { trait: GoodTrait; from: Named } | null
  /** Hiện sẵn toàn bộ hiệu ứng (Bottom Sheet); mặc định chạm mới hiện */
  full?: boolean
}

export default function TraitBadges({ traits, inherited, full }: Props) {
  const { t } = useStore()
  const [open, setOpen] = useState<TraitId | null>(null)
  const list: TraitId[] = inherited ? [...traits, inherited.trait] : [...traits]
  const source = inherited ? t('trait.inheritedFrom', { name: discipleName(t, inherited.from) }) : ''

  if (full)
    return (
      <ul className="grid gap-1" data-testid="traits">
        {list.map((id, i) => (
          <li key={id} className={`rounded-md border px-2 py-1 text-xs ${traitTone(id)}`}>
            <b>{t(`trait.${id}.name`)}</b> · {traitEffect(t, id)}
            {inherited && i === list.length - 1 && <span className="block text-smoke italic">{source}</span>}
          </li>
        ))}
      </ul>
    )

  return (
    <div data-testid="traits">
      <div className="flex flex-wrap gap-1">
        {list.map((id) => (
          <button key={id} type="button" title={traitEffect(t, id)} aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)} className={`min-h-7 rounded border px-1.5 text-xs font-bold ${traitTone(id)}`} data-testid={`trait-${id}`}>
            {t(`trait.${id}.name`)}
          </button>
        ))}
      </div>
      {open && <p className="mt-1 text-xs text-ink">{traitEffect(t, open)}</p>}
    </div>
  )
}
