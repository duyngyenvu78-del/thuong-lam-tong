import { Mountain, Sprout, Store, Wand2 } from 'lucide-react'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { assignJob, canWork, jobScore, quickAssign } from '../../systems/engine'
import { hasTrait, JOB_BUILDING, jobSlots, living, materialRates, workers } from '../../systems/tick'
import type { Job } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'

const JOBS: { id: Job; icon: typeof Sprout }[] = [
  { id: 'farm', icon: Sprout },
  { id: 'mine', icon: Mountain },
  { id: 'shop', icon: Store },
]
const BUILDING_NAME = { alchemyLevel: 'alchemy', arrayLevel: 'array', libraryLevel: 'library' } as const

export default function WorkPanel() {
  const { t, game, update, toast } = useStore()
  const g = game!
  const idle = living(g).filter((d) => canWork(d) && !d.workAssignment)
  const rates = materialRates(g)
  const output: Record<Job, string> = {
    farm: t('work.farm.output', { n: (rates.spiritGrass * 60).toFixed(1) }),
    mine: t('work.mine.output', { n: (rates.redIron * 60).toFixed(1) }),
    shop: t('work.shop.output', { n: g.junk.filter((id) => g.inventory[id]).length }),
  }

  const quick = () => {
    const count = update(quickAssign) ?? 0
    if (count) playSfx('wood')
    toast(count ? t('work.quickDone', { n: count }) : t('work.quickNone'))
  }

  return (
    <InkFrame data-testid="work-panel">
      <p className="flex flex-wrap items-center justify-between gap-2">
        <b className="font-serif">{t('work.title')}</b>
        <InkButton variant="primary" className="text-xs" onClick={quick} data-testid="quick-assign">
          <Wand2 className="size-4 shrink-0" /> {t('work.quick')}
        </InkButton>
      </p>
      <p className="my-1 text-xs text-smoke">{t('work.hint')}</p>
      <div className="grid gap-2">
        {JOBS.map(({ id, icon: Icon }) => {
          const here = workers(g, id)
          const slots = jobSlots(g, id)
          const candidates = [...idle].sort((a, b) => jobScore(b, id) - jobScore(a, id))
          return (
            <section key={id} className="rounded-md border border-gold/60 p-2" data-testid={`job-${id}`}>
              <p className="flex items-center gap-1.5 text-sm">
                <Icon className="size-4 shrink-0 text-jade" />
                <b className="font-serif">{t(`work.${id}.name`)}</b>
                <span className="ml-auto text-xs tabular-nums text-smoke">{here.length}/{slots}</span>
              </p>
              <p className="text-xs tabular-nums text-smoke">{output[id]}</p>
              <ul className="mt-1 grid gap-1">
                {here.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 rounded bg-paper-2 px-2 text-xs">
                    <span>{discipleName(t, d)}</span>
                    <button type="button" className="min-h-8 shrink-0 text-cinnabar underline" onClick={() => update((s) => assignJob(s, d.id, null))} data-testid={`unassign-${d.id}`}>
                      {t('work.remove')}
                    </button>
                  </li>
                ))}
              </ul>
              {here.length < slots && candidates.length > 0 && (
                <select
                  value=""
                  onChange={(e) => e.target.value && update((s) => assignJob(s, e.target.value, id))}
                  className="mt-1 min-h-9 w-full rounded-md border border-dashed border-gold-2 bg-paper px-2 text-xs"
                  data-testid={`add-${id}`}
                >
                  <option value="">{t('work.add')}</option>
                  {candidates.map((d) => (
                    <option key={d.id} value={d.id}>{discipleName(t, d)}</option>
                  ))}
                </select>
              )}
              {slots < 3 && <p className="mt-1 text-[0.625rem] text-smoke">{t('work.moreSlots', { name: t(`${BUILDING_NAME[JOB_BUILDING[id]]}.name`) })}</p>}
            </section>
          )
        })}
      </div>
      {living(g).some((d) => d.rank === 'outer' && hasTrait(d, 'proud')) && <p className="mt-1 text-xs text-cinnabar">{t('work.proud')}</p>}
    </InkFrame>
  )
}
