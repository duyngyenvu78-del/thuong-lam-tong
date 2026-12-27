import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { MAX_DISCIPLES } from '../../data/config'
import { REALM_KEYS } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { discipleAvatar } from '../../systems/avatar'
import { recruit } from '../../systems/engine'
import type { Disciple } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'

const ZOOMS = { fit: 0.75, full: 1, master: 1.2 }
type Zoom = keyof typeof ZOOMS

export default function LineageTab() {
  const { t, game, update, emit } = useStore()
  const g = game!
  const [open, setOpen] = useState<string | null>(null)
  const [zoom, setZoom] = useState<Zoom>('full')
  const [master, ...others] = [...g.disciples].sort((a, b) => Number(b.isMaster) - Number(a.isMaster))

  const select = (id: string) => {
    // Đang được hướng dẫn thì chạm luôn là mở, không đóng
    setOpen(open === id && g.ftue.completed ? null : id)
    emit(`open:${id}`)
  }
  const train = (id: string) => {
    update((state) => {
      const d = state.disciples.find((x) => x.id === id)!
      d.training = g.ftue.completed ? !d.training : true
    })
    emit(`train:${id}`)
  }

  const card = (d: Disciple) => {
    const expanded = open === d.id
    return (
      <InkFrame key={d.id} className={`${expanded ? 'col-span-2' : ''} ${d.isMaster ? 'mx-auto w-full max-w-64 !border-cinnabar/60' : ''} !p-2`}>
        <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => select(d.id)} aria-expanded={expanded} data-ftue-target={`card-${d.id}`} data-testid={`card-${d.id}`}>
          <img src={discipleAvatar(d.portrait)} alt="" className="size-12 shrink-0 rounded-full border border-gold-2" />
          <span className="min-w-0">
            <span className="block font-serif text-sm leading-tight font-bold">{discipleName(t, d)}</span>
            <span className="block text-xs text-smoke">{t(d.isMaster ? 'role.master' : 'role.disciple')}</span>
            <span className="block text-xs text-jade">{t('realm.layer', { realm: t(REALM_KEYS[d.realm]), n: d.layer })}</span>
            {d.training && <span className="block text-xs font-medium text-cinnabar">{t('lineage.training')}</span>}
          </span>
        </button>
        {expanded && (
          <div className="animate-rise mt-2 border-t border-gold/40 pt-2 text-sm">
            <dl className="grid grid-cols-2 gap-x-2 gap-y-1">
              <dt className="text-smoke">{t('stat.root')}</dt>
              <dd>{t(`root.${d.root}`)} · {t(`element.${d.element}`)}</dd>
              <dt className="text-smoke">{t('stat.weapon')}</dt>
              <dd>{d.weapon ? t(`item.${d.weapon}.name`) : t('common.none')}</dd>
            </dl>
            <p className="mt-1 flex justify-between gap-2 rounded bg-paper-2 px-2 py-1" data-ftue-target={d.isMaster ? 'lifespan' : undefined}>
              <span className="text-smoke">{t('stat.lifespan')}</span>
              <b className="tabular-nums">{t('stat.years', { a: Math.floor(d.age), b: d.lifespan })}</b>
            </p>
            {!d.isMaster && (
              <InkButton className="mt-2 w-full" variant={d.training ? 'ghost' : 'jade'} onClick={() => train(d.id)} data-ftue-target={`train-${d.id}`} data-testid={`train-${d.id}`}>
                {t(d.training ? 'lineage.stopTraining' : 'lineage.train')}
              </InkButton>
            )}
          </div>
        )}
      </InkFrame>
    )
  }

  return (
    <div className="relative h-full">
      <div className="h-full overflow-auto p-3 pb-24">
        <div style={{ zoom: ZOOMS[zoom] }} data-testid="tree">
          {card(master)}
          <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="h-6 w-full text-gold-2" aria-hidden>
            <path d="M50 0v6M25 12V6h50v6" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="grid grid-cols-2 items-start gap-2">{others.map(card)}</div>
          {g.recruitTokens > 0 && g.disciples.length < MAX_DISCIPLES && (
            <InkButton variant="primary" className="mt-3 w-full" onClick={() => update(recruit)} data-testid="recruit">
              <UserPlus className="size-4" /> {t('lineage.recruit', { n: g.recruitTokens })}
            </InkButton>
          )}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-4 flex justify-center px-3" data-testid="zoombar">
        <div className="flex gap-1 rounded-lg border border-gold-2 bg-paper p-1 shadow-lg">
          {(Object.keys(ZOOMS) as Zoom[]).map((z) => (
            <button
              key={z}
              type="button"
              aria-pressed={zoom === z}
              onClick={() => {
                setZoom(z)
                if (z === 'master') {
                  setOpen(master.id)
                  requestAnimationFrame(() => document.querySelector(`[data-testid="card-${master.id}"]`)?.scrollIntoView({ block: 'center' }))
                }
              }}
              className={`min-h-9 rounded-md px-3 text-xs font-medium ${zoom === z ? 'bg-jade text-paper' : 'text-ink'}`}
            >
              {t(`zoom.${z}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
