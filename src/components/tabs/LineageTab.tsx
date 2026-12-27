import { useEffect, useState } from 'react'
import { REALM_KEYS } from '../../data/realms'
import { ELEMENTS } from '../../data/items'
import { discipleName, useStore } from '../../store'
import { discipleAvatar } from '../../systems/avatar'
import { isFading, isReadyForTribulation, living } from '../../systems/tick'
import type { TabId } from '../../types/game'
import TribulationModal from '../common/TribulationModal'
import DiscipleSheet from '../lineage/DiscipleSheet'
import Shrine from '../lineage/Shrine'
import SectTree from '../lineage/SectTree'

export default function LineageTab({ go }: { go: (tab: TabId, discipleId?: string) => void }) {
  const { t, game, emit } = useStore()
  const g = game!
  const [mode, setMode] = useState<'tree' | 'list' | 'shrine'>('tree')
  const [open, setOpen] = useState<string | null>(null)
  const [trial, setTrial] = useState<string | null>(null)
  const [filter, setFilter] = useState({ realm: 'all', rank: 'all', element: 'all', fading: false })
  const lesson = !g.ftue.completed && g.ftue.step === 2 ? g.ftue.sub : null

  // Hướng dẫn: đóng phiếu chi tiết khi mục tiêu kế tiếp nằm ngoài nó
  useEffect(() => {
    if (!g.ftue.completed && (g.ftue.step !== 2 || g.ftue.sub === 3)) setOpen(null)
  }, [g.ftue.step, g.ftue.sub, g.ftue.completed])
  useEffect(() => {
    if (lesson !== null) setMode('tree')
  }, [lesson])

  const select = (id: string) => {
    setOpen(id)
    const d = g.disciples.find((x) => x.id === id)!
    emit(`open:${d.isMaster ? 'master' : id}`)
  }

  const list = living(g).filter(
    (d) =>
      (filter.realm === 'all' || d.realm === Number(filter.realm)) &&
      (filter.rank === 'all' || d.rank === filter.rank) &&
      (filter.element === 'all' || d.element === filter.element) &&
      (!filter.fading || isFading(d)),
  )

  const select_ = (key: 'realm' | 'rank' | 'element', options: [string, string][]) => (
    <select value={filter[key]} onChange={(e) => setFilter({ ...filter, [key]: e.target.value })} aria-label={t(`filter.${key}`)} data-testid={`filter-${key}`} className={`min-h-10 min-w-0 rounded-md border border-gold-2 bg-paper px-1 text-xs ${key === 'element' ? 'col-span-2' : ''}`}>
      <option value="all">{t(`filter.${key}`)}</option>
      {options.map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  )

  return (
    <div className="flex h-full flex-col">
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-gold/50 bg-paper-2 p-1">
        {(['tree', 'list', 'shrine'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} data-testid={`lineage-${m}`} className={`min-h-10 rounded-md px-1 text-xs leading-tight font-bold ${mode === m ? 'bg-jade text-paper' : 'text-smoke'}`}>
            {t(`lineage.mode.${m}`)}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {mode === 'shrine' ? (
          <Shrine />
        ) : mode === 'tree' ? (
          <SectTree list={g.disciples} focusId={lesson === 3 ? 'tran' : null} onSelect={(d) => !d.fallen && select(d.id)} />
        ) : (
          <div className="h-full overflow-y-auto p-3">
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              {select_('realm', REALM_KEYS.map((k, i) => [String(i), t(k)]))}
              {select_('rank', (['master', 'elder', 'core', 'inner', 'outer'] as const).map((r) => [r, t(`rank.${r}`)]))}
              {select_('element', ELEMENTS.map((e) => [e, t(`element.${e}`)]))}
            </div>
            <label className="mb-2 flex min-h-9 items-center gap-2 text-sm">
              <input type="checkbox" className="size-5 accent-jade" checked={filter.fading} onChange={(e) => setFilter({ ...filter, fading: e.target.checked })} data-testid="filter-fading" />
              {t('filter.fading')}
            </label>
            {list.length === 0 && <p className="py-6 text-center text-sm text-smoke">{t('filter.empty')}</p>}
            <ul className="grid gap-2">
              {list.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => select(d.id)} className="flex w-full items-center gap-2 rounded-md border border-gold/60 p-2 text-left" data-testid="row">
                    <img src={discipleAvatar(d.portrait, d.gender)} alt="" className="size-11 shrink-0 rounded-full border border-gold-2" />
                    <span className="min-w-0 flex-1 text-xs">
                      <b className="block font-serif text-sm">{discipleName(t, d)}</b>
                      <span className="text-jade">{t(`rank.${d.rank}`)} · {t('realm.layer', { realm: t(REALM_KEYS[d.realm]), n: d.layer })}</span>
                      <span className={`block tabular-nums ${isFading(d) ? 'font-bold text-cinnabar' : 'text-smoke'}`}>{t(`element.${d.element}`)} · {t('stat.years', { a: Math.floor(d.age), b: d.lifespan })}</span>
                    </span>
                    {isReadyForTribulation(g, d) && <span className="size-3 shrink-0 rounded-full bg-gold ring-2 ring-cinnabar" title={t('lineage.ready')} />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {open && <DiscipleSheet id={open} onClose={() => setOpen(null)} onTrial={setTrial} go={go} />}
      {trial && <TribulationModal discipleId={trial} onClose={() => setTrial(null)} />}
    </div>
  )
}
