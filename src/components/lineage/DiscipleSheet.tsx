import { useState } from 'react'
import { REALM_KEYS } from '../../data/realms'
import { discipleName, formatNumber, useStore } from '../../store'
import { INHERIT_COST, INHERIT_GRASS } from '../../data/config'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import {
  assignJob, assignPupil, canPayInherit, canWork, expel, generationOf, inherit, inheritable, pupilsFor, setRank, setTraining, succeed,
  usePillOn as givePill,
} from '../../systems/engine'
import { combatPower, cultivationRate, hasTrait, isCultivator, isReadyForTribulation, jobSlots, needOf, TRAINING_COST, wage, workers } from '../../systems/tick'
import type { Job, Rank, TabId } from '../../types/game'
import InkButton from '../common/InkButton'
import Modal from '../common/Modal'
import TraitBadges from '../common/TraitBadges'

interface Props {
  id: string
  onClose: () => void
  onTrial: (id: string) => void
  go: (tab: TabId, discipleId?: string) => void
}

export default function DiscipleSheet({ id, onClose, onTrial, go }: Props) {
  const { t, game, update, emit, confirm } = useStore()
  const g = game!
  const [picking, setPicking] = useState(false)
  const [withSeal, setWithSeal] = useState(false)
  const d = g.disciples.find((x) => x.id === id)
  if (!d) return null
  const name = discipleName(t, d)
  const teacher = g.disciples.find((x) => x.id === d.parentId)
  const pupils = pupilsFor(g, d)
  const tutorialId = d.isMaster ? 'master' : d.id
  const teaching = !g.ftue.completed
  const offer = inheritable(g, d)
  const peak = isReadyForTribulation(g, d)

  const seal = (pupilId: string) => {
    if (update((state) => inherit(state, pupilId))) playSfx('bell')
  }

  const train = () => {
    update((state) => setTraining(state, d.id, teaching ? true : !d.training))
    emit(`train:${d.id}`)
  }
  const sure = async (title: string, body: string, run: () => void) => {
    if (await confirm({ title, body, danger: true })) run()
  }
  const row = (label: string, value: string) => (
    <div className="contents">
      <dt className="text-smoke">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  )

  return (
    <Modal title={name} sheet onClose={onClose} coach={teaching}>
      <div className="mb-2 flex items-center gap-3">
        <img src={discipleAvatar(d.portrait, d.gender)} alt="" className="size-16 shrink-0 rounded-full border border-gold-2" />
        <div className="min-w-0 text-sm">
          <p className="font-bold text-cinnabar">{t(`rank.${d.rank}`)} · {t('lineage.generation', { n: generationOf(g, d) })}</p>
          <p className="text-jade">{t('realm.layer', { realm: t(REALM_KEYS[d.realm]), n: d.layer })}</p>
          {teacher && <p className="text-xs text-smoke">{t('lineage.teacher', { name: discipleName(t, teacher) })}</p>}
        </div>
      </div>
      <p className="mb-2 flex justify-between gap-2 rounded bg-paper-2 px-2 py-1.5 text-sm" data-ftue-target={d.isMaster ? 'lifespan' : undefined} data-testid="lifespan">
        <span className="text-smoke">{t('stat.lifespan')}</span>
        <b className={`tabular-nums ${d.lifespan - d.age < 15 ? 'text-cinnabar' : ''}`}>{t('stat.years', { a: Math.floor(d.age), b: d.lifespan })}</b>
      </p>
      <div className="mb-2">
        <TraitBadges traits={d.traits} inherited={d.inherited} full />
        {offer && (
          <InkButton variant="ghost" className="mt-1.5 w-full text-xs" disabled={!canPayInherit(g)} onClick={() => seal(d.id)} data-testid="inherit">
            {t('lineage.seal', { trait: t(`trait.${offer.trait}.name`), name: discipleName(t, offer.teacher), n: INHERIT_COST, g: INHERIT_GRASS })}
          </InkButton>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm tabular-nums">
        {row(t('stat.cultivation'), `${formatNumber(d.cultivation)}/${formatNumber(needOf(g, d.realm, d.layer))} · +${cultivationRate(g, d).toFixed(1)}/s`)}
        {row(t('stat.root'), `${t(`rootFull.${d.root}`)} · ${t(`element.${d.element}`)}`)}
        {row(t('stat.power'), formatNumber(combatPower(g, d)))}
        {row(t('stat.health'), `${Math.floor(d.hp)}%`)}
        {row(t('stat.wage'), t('recruit.wage', { n: wage(d).toFixed(2) }))}
        {row(t('stat.weapon'), d.weapon ? t(`item.${d.weapon}.name`) : t('common.none'))}
        {row(t('stat.armor'), d.armor ? t(`item.${d.armor}.name`) : t('common.none'))}
        {row(t('stat.technique'), d.technique ? t(`item.${d.technique}.name`) : t('common.none'))}
      </dl>
      {!d.isMaster && (
        <label className="mt-2 flex items-center justify-between gap-2 text-sm">
          <span className="text-smoke">{t('stat.rank')}</span>
          <select value={d.rank} onChange={(e) => update((state) => setRank(state, d.id, e.target.value as Rank))} className="min-h-10 rounded-md border border-gold-2 bg-paper px-2" data-testid="rank">
            {(['elder', 'core', 'inner', 'outer'] as const).map((r) => (
              <option key={r} value={r} disabled={(r === 'elder' && d.realm < 1) || (r === 'outer' && hasTrait(d, 'proud'))}>{t(`rank.${r}`)}</option>
            ))}
          </select>
        </label>
      )}
      {!d.isMaster && hasTrait(d, 'proud') && <p className="mt-1 text-xs text-cinnabar">{t('work.proud')}</p>}
      {canWork(d) && (
        <label className="mt-2 flex items-center justify-between gap-2 text-sm">
          <span className="text-smoke">{t('work.title')}</span>
          <select value={d.workAssignment ?? ''} onChange={(e) => update((state) => assignJob(state, d.id, (e.target.value || null) as Job | null))} className="min-h-10 rounded-md border border-gold-2 bg-paper px-2" data-testid="job">
            <option value="">{t('work.idle')}</option>
            {(['farm', 'mine', 'shop'] as const).map((j) => (
              <option key={j} value={j} disabled={d.workAssignment !== j && workers(g, j).length >= jobSlots(g, j)}>{t(`work.${j}.name`)}</option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <InkButton className="col-span-2" variant={d.training ? 'ghost' : 'jade'} onClick={train} data-ftue-target={`train-${tutorialId}`} data-testid={`train-${tutorialId}`}>
          {d.training ? t('lineage.stopTraining') : t('lineage.trainCost', { n: TRAINING_COST })}
        </InkButton>
        {isCultivator(d) ? (
          <InkButton className="col-span-2" variant="primary" disabled={!peak} onClick={() => onTrial(d.id)} data-testid="sheet-trial">
            {t(peak ? 'trib.title' : 'trib.need')}
          </InkButton>
        ) : (
          <InkButton className="col-span-2" variant="primary" onClick={() => update((state) => setRank(state, d.id, 'inner'))} data-testid="to-inner">
            {t('lineage.toInner')}
          </InkButton>
        )}
        <InkButton variant="ghost" disabled={!g.inventory.qiPill} onClick={() => update((state) => givePill(state, d.id, 'qiPill'))} data-testid="give-qiPill">
          {t('lineage.givePill', { item: t('item.qiPill.name'), n: g.inventory.qiPill ?? 0 })}
        </InkButton>
        <InkButton variant="ghost" disabled={!g.inventory.longevityPill} onClick={() => update((state) => givePill(state, d.id, 'longevityPill'))}>
          {t('lineage.givePill', { item: t('item.longevityPill.name'), n: g.inventory.longevityPill ?? 0 })}
        </InkButton>
        <InkButton variant="ghost" className="col-span-2" onClick={() => go('inventory', d.id)} data-testid="to-gear">
          {t('lineage.gear')}
        </InkButton>
        <InkButton variant="ghost" disabled={!pupils.length} onClick={() => setPicking(!picking)} data-testid="take-pupil">
          {t('lineage.takePupil')}
        </InkButton>
        {!d.isMaster && (
          <>
            <InkButton variant="ghost" data-testid="abdicate" onClick={() => sure(t('lineage.abdicate'), t('lineage.abdicateConfirm', { name }), () => update((state) => succeed(state, d.id)))}>
              {t('lineage.abdicate')}
            </InkButton>
            <InkButton
              variant="ghost"
              className="col-span-2 !text-cinnabar"
              data-testid="expel"
              onClick={() =>
                sure(t('lineage.expel'), t('lineage.expelConfirm', { name }), () => {
                  update((state) => expel(state, d.id))
                  onClose()
                })
              }
            >
              {t('lineage.expel')}
            </InkButton>
          </>
        )}
      </div>
      {picking && (
        <div className="mt-2 grid gap-1.5 rounded-md border border-gold/60 p-2">
          <label className="flex min-h-9 items-center gap-2 text-xs">
            <input type="checkbox" className="size-5 shrink-0 accent-jade" checked={withSeal && canPayInherit(g)} disabled={!canPayInherit(g)} onChange={(e) => setWithSeal(e.target.checked)} data-testid="with-seal" />
            {t('lineage.withSeal', { trait: t(`trait.${d.traits[0]}.name`), n: INHERIT_COST, g: INHERIT_GRASS })}
          </label>
          {pupils.map((p) => (
            <InkButton
              key={p.id}
              variant="ghost"
              data-testid={`pupil-${p.id}`}
              onClick={() => {
                update((state) => assignPupil(state, d.id, p.id))
                if (withSeal) seal(p.id)
              }}
            >
              {discipleName(t, p)}
            </InkButton>
          ))}
        </div>
      )}
    </Modal>
  )
}
