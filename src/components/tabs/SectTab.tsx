import { Check, ChevronRight, FlaskConical, Library, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { GOAL_GRADE, MAX_BUILDING, MAX_DISCIPLES, SPEND_CONFIRM_OVER } from '../../data/config'
import { ITEM_BY_ID, RECIPES } from '../../data/items'
import { REALM_KEYS, ZONES } from '../../data/realms'
import { ads } from '../../services/ads'
import { discipleName, formatNumber, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import {
  assistToPeak, buildingCost, buildingLevel, canCraft, craft, craftCost, dismissCandidate, gradeStatus, promote,
  recruit, recruitFee, refreshCandidates, refreshWithToken, upgrade,
} from '../../systems/engine'
import { MIN_HP_TO_GO, zoneUnlocked } from '../../systems/expedition'
import { affinity, calendar, economy, gearPower, hasTrait, isCultivator, isFading, isReadyForTribulation, lifespanFactor, living, masterOf, materialRates, needOf, wage } from '../../systems/tick'
import type { BuildingId, GameState, TabId, TFunction } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import TraitBadges from '../common/TraitBadges'
import TribulationModal from '../common/TribulationModal'
import WorkPanel from '../sect/WorkPanel'
import { RelicIcon } from '../screens/RelicIcon'

interface Todo {
  text: string
  tab: TabId
  who?: string
  trial?: string
  alarm?: boolean
}

/** Việc nên làm, xét theo đúng thứ tự ưu tiên trên trạng thái thật */
function suggestion(t: TFunction, g: GameState): Todo {
  const all = living(g)
  const name = (d: (typeof all)[number]) => discipleName(t, d)

  const ready = all.find((d) => isReadyForTribulation(g, d) && isCultivator(d))
  if (ready) return { text: t('todo.trial', { name: name(ready) }), tab: 'sect', trial: ready.id }
  const waiting = all.find((d) => isReadyForTribulation(g, d))
  if (waiting) return { text: t('todo.promoteInner', { name: name(waiting) }), tab: 'lineage' }

  const fading = all.find(isFading)
  if (fading) return { text: t('todo.lifespan', { name: name(fading), n: Math.max(0, Math.ceil(fading.lifespan - fading.age)) }), tab: 'lineage', alarm: true }

  for (const d of all)
    for (const id of Object.keys(g.inventory)) {
      const { slot, power = 0 } = ITEM_BY_ID[id]
      if (slot && power * affinity(d, id) > gearPower(d, slot)) return { text: t('todo.gear', { name: name(d), item: t(`item.${id}.name`) }), tab: 'inventory', who: d.id }
    }

  if (economy(g).net < 0) return { text: t('todo.deficit'), tab: 'sect', alarm: true }
  if (g.arrayLevel === 0) return { text: t('todo.array'), tab: 'sect' }

  // Bí cảnh đúng cảnh giới đang có, ưu tiên đệ tử, không bao giờ gợi ý ải bị phạt
  const fit = [...all]
    .sort((a, b) => Number(a.isMaster) - Number(b.isMaster) || b.realm - a.realm)
    .filter(isCultivator)
    .map((d) => ({ d, zone: ZONES.find((z) => z.realm === d.realm && zoneUnlocked(g, z)) }))
    .find((x) => x.zone && x.d.hp >= MIN_HP_TO_GO && g.stones >= x.zone.fee)
  if (fit) return { text: t('todo.zone', { name: name(fit.d), zone: t(`zone.${fit.zone!.id}.name`) }), tab: 'realm' }

  const status = gradeStatus(g)
  if (status?.ok) return { text: t('todo.promote', { grade: t(`grade.${status.next}`) }), tab: 'sect' }
  return { text: t('todo.rest'), tab: 'lineage' }
}

const BUILDINGS: { id: BuildingId; icon: typeof Sparkles }[] = [
  { id: 'array', icon: Sparkles },
  { id: 'alchemy', icon: FlaskConical },
  { id: 'library', icon: Library },
]

export default function SectTab({ go }: { go: (tab: TabId, discipleId?: string) => void }) {
  const { t, game, update, emit, settings, confirm, toast } = useStore()
  const g = game!
  const [trial, setTrial] = useState<string | null>(null)
  const [detail, setDetail] = useState(false)
  const master = masterOf(g)
  const need = needOf(g, master.realm, master.layer)
  const ready = isReadyForTribulation(g, master)
  const assist = !ready && !g.ftue.completed && g.ftue.step === 5 && master.realm === 0
  const todo = suggestion(t, g)
  const money = economy(g)
  const materials = materialRates(g)
  const scale = Math.max(money.income, money.expense, 1)
  const status = gradeStatus(g)

  const spend = async (cost: number, title: string) =>
    !settings.confirmSpend || cost <= SPEND_CONFIRM_OVER || (await confirm({ title, body: t('common.spend', { n: cost }) }))

  const done = (ok: boolean | undefined) => {
    if (ok) playSfx('bell')
    else toast(t('common.notEnough'))
  }

  const build = async (id: BuildingId) => {
    if (!(await spend(buildingCost(g, id), t(`${id}.name`)))) return
    const ok = update((state) => upgrade(state, id))
    done(ok)
    if (ok && id === 'array') emit('array:upgraded')
  }

  const enlist = async (id: string, fee: number, token: boolean) => {
    if (living(g).length >= MAX_DISCIPLES) return toast(t('recruit.full'))
    if (!token && !(await spend(fee, t('recruit.title')))) return
    done(update((state) => recruit(state, id, token)))
  }

  const freeRefresh = async () => {
    if (await ads.showRewarded('recruit-refresh', () => confirm({ title: t('ads.title'), body: t('ads.body') }))) {
      update(refreshCandidates)
      toast(t('recruit.refreshed'))
    }
  }

  const doTodo = () => {
    if (todo.trial) setTrial(todo.trial)
    else go(todo.tab, todo.who)
  }

  return (
    <div className="grid h-full grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-6">
      <button type="button" className="text-left" data-ftue-target="todo-card" data-testid="todo" onClick={doTodo}>
        <InkFrame className="flex items-center gap-2 !border-cinnabar/70 px-4">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-cinnabar">{t('todo.title')}</span>
            <span className={`text-sm ${todo.alarm ? 'font-medium text-cinnabar' : ''}`}>{todo.text}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-gold-2" />
        </InkFrame>
      </button>

      <InkFrame>
        <button type="button" className="w-full text-left" onClick={() => setDetail(!detail)} aria-expanded={detail} data-testid="treasury">
          <span className="flex items-baseline justify-between gap-2">
            <b className="font-serif">{t('treasury.title')}</b>
            <span className={`text-sm font-bold tabular-nums ${money.net < 0 ? 'text-cinnabar' : 'text-jade-2'}`}>
              {t(money.net < 0 ? 'treasury.losing' : 'treasury.saving', { n: Math.abs(money.net * 60).toFixed(0) })}
            </span>
          </span>
          {([['treasury.earn', money.income, 'bg-jade-2'], ['treasury.spend', money.expense, 'bg-cinnabar']] as const).map(([key, value, color]) => (
            <span key={key} className="mt-1 flex items-center gap-2 text-xs">
              <span className="w-20 shrink-0 text-smoke">{t(key)}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-2">
                <span className={`block h-full ${color}`} style={{ width: `${(value / scale) * 100}%` }} />
              </span>
            </span>
          ))}
        </button>
        {detail && (
          <dl className="animate-rise mt-2 grid grid-cols-[1fr_auto] gap-x-2 border-t border-gold/40 pt-2 text-xs tabular-nums" data-testid="treasury-detail">
            {([['vein', money.vein], ['array', money.array], ['mine', money.mine], ['shop', money.shop], ['wages', -money.wages], ['training', -money.training], ['upkeep', -money.upkeep], ['saved', money.saved]] as const).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-smoke">{t(`treasury.${key}`)}</dt>
                <dd className="text-right">{value >= 0 ? '+' : ''}{(value + 0).toFixed(2)}/s</dd>
              </div>
            ))}
            {(['spiritGrass', 'redIron'] as const).map((id) => (
              <div key={id} className="contents">
                <dt className="text-smoke">{t(`item.${id}.name`)}</dt>
                <dd className="text-right">{t('treasury.perMinute', { n: (materials[id] * 60).toFixed(1) })}</dd>
              </div>
            ))}
          </dl>
        )}
      </InkFrame>

      <InkFrame>
        <div className="flex items-center gap-3">
          <img src={discipleAvatar(master.portrait, master.gender)} alt="" className="size-16 shrink-0 rounded-full border border-gold-2" />
          <div className="min-w-0 flex-1">
            <p className="font-serif font-bold">{discipleName(t, master)}</p>
            <p className="text-xs text-smoke">{t('realm.layer', { realm: t(REALM_KEYS[master.realm]), n: master.layer })}</p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2 ring-1 ring-gold/60">
              <div className="h-full bg-jade-2" style={{ width: `${Math.min(100, (master.cultivation / need) * 100)}%` }} />
            </div>
            <p className="mt-0.5 text-xs tabular-nums text-smoke">{t('stat.cultivation')} {formatNumber(master.cultivation)}/{formatNumber(need)}</p>
          </div>
        </div>
        <InkButton
          variant="primary"
          className="mt-2 w-full"
          data-ftue-target="breakthrough"
          data-testid="breakthrough"
          disabled={!ready && !assist}
          onClick={() => (ready ? setTrial(master.id) : update(assistToPeak))}
        >
          {t(assist ? 'trib.assist' : ready ? 'trib.openV2' : 'trib.need')}
        </InkButton>
      </InkFrame>

      <InkFrame data-testid="grade">
        <p className="flex flex-wrap items-baseline justify-between gap-1">
          <b className="font-serif">{t('grade.title')} · {t(`grade.${g.grade}`)}</b>
          <span className="text-xs text-cinnabar">{t('grade.goal', { grade: t(`grade.${GOAL_GRADE}`) })}</span>
        </p>
        <ol className="my-2 flex justify-between gap-0.5">
          {[9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
            <li key={n} title={t(`grade.${n}`)} className={`grid h-7 flex-1 place-items-center rounded-sm border text-[0.625rem] font-bold ${n >= g.grade ? 'border-jade bg-jade text-paper' : n === GOAL_GRADE ? 'border-2 border-cinnabar text-cinnabar' : 'border-gold/60 text-smoke'}`}>
              {t(`grade.short.${n}`)}
            </li>
          ))}
        </ol>
        {status ? (
          <>
            <ul className="mb-2 grid gap-0.5 text-xs">
              {[
                [status.realm, t('grade.needRealm', { realm: t(REALM_KEYS[status.rule.realm]) })],
                [status.members, t('grade.needMembers', { a: living(g).length, b: status.rule.members })],
                [status.stones, t('grade.needStones', { n: status.rule.cost })],
              ].map(([ok, label]) => (
                <li key={label as string} className={`flex items-center gap-1.5 ${ok ? 'text-jade-2' : 'text-smoke'}`}>
                  {ok ? <Check className="size-3.5 shrink-0" /> : <X className="size-3.5 shrink-0" />}
                  <span className="tabular-nums">{label}</span>
                </li>
              ))}
            </ul>
            <InkButton className="w-full" disabled={!status.ok} onClick={async () => (await spend(status.rule.cost, t('grade.title'))) && done(update(promote))} data-testid="promote">
              {t('grade.promote', { grade: t(`grade.${status.next}`) })}
            </InkButton>
          </>
        ) : (
          <p className="text-xs text-jade">{t('grade.max')}</p>
        )}
      </InkFrame>

      <WorkPanel />

      {BUILDINGS.map(({ id, icon: Icon }) => {
        const level = buildingLevel(g, id)
        const cost = buildingCost(g, id)
        return (
          <InkFrame key={id}>
            <p className="flex items-center gap-2 font-serif font-bold">
              <Icon className="size-4 shrink-0 text-jade" />
              {t(`${id}.name`)} · {t('array.level', { n: level })}
            </p>
            <p className="mb-2 text-xs text-smoke">{t(`${id}.descV2`)}</p>
            <InkButton
              className="w-full tabular-nums"
              disabled={g.stones < cost || level >= MAX_BUILDING}
              onClick={() => build(id)}
              data-ftue-target={id === 'array' ? 'upgrade-array' : undefined}
              data-testid={id === 'array' ? 'upgrade' : `upgrade-${id}`}
            >
              {level >= MAX_BUILDING ? t('common.maxLevel') : t('array.upgrade', { n: cost })}
            </InkButton>
            {id === 'alchemy' && level > 0 && (
              <ul className="mt-2 grid gap-1.5 border-t border-gold/40 pt-2">
                {RECIPES.map((r) => (
                  <li key={r.item} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-xs">
                      <b className="block">{t(`item.${r.item}.name`)} <span className="tabular-nums text-jade">×{g.inventory[r.item] ?? 0}</span></b>
                      <span className="text-smoke tabular-nums">
                        {level < r.level
                          ? t('alchemy.needLevel', { n: r.level })
                          : [`${craftCost(g, r.stones)} ${t('common.stones')}`, ...Object.entries(r.materials).map(([m, n]) => `${t(`item.${m}.name`)} ${g.inventory[m] ?? 0}/${n}`)].join(' · ')}
                      </span>
                    </span>
                    <InkButton className="shrink-0" disabled={!canCraft(g, r.item)} onClick={() => done(update((state) => craft(state, r.item)))} data-testid={`craft-${r.item}`}>
                      {t('alchemy.craft')}
                    </InkButton>
                  </li>
                ))}
              </ul>
            )}
          </InkFrame>
        )
      })}

      <InkFrame data-testid="recruit-panel">
        <p className="flex flex-wrap items-baseline justify-between gap-1">
          <b className="font-serif">{t('recruit.title')}</b>
          <span className="text-xs tabular-nums text-smoke">{t('recruit.status', { a: living(g).length, b: MAX_DISCIPLES, tokens: g.recruitTokens })}</span>
        </p>
        <p className="mb-2 text-xs tabular-nums text-smoke">{t('recruit.next', { y: calendar(g.refreshAt).year })}</p>
        <ul className="grid gap-2">
          {g.candidates.map((c) => (
            <li key={c.id} className="rounded-md border border-gold/50 p-2" data-testid="candidate">
              <div className="flex items-center gap-2">
                <img src={discipleAvatar(c.portrait, c.gender)} alt="" className="size-12 shrink-0 rounded-full border border-gold-2" />
                <div className="min-w-0 text-xs">
                  <p className="font-serif text-sm font-bold">{discipleName(t, c)}</p>
                  <p className={c.root === 'heaven' || c.root === 'dual' ? 'font-bold text-cinnabar' : 'text-jade'}>{t(`rootFull.${c.root}`)} · {t(`element.${c.element}`)}</p>
                  <p className="tabular-nums text-smoke">
                    {t(`gender.${c.gender}`)} · {t('stat.years', { a: c.age, b: Math.round(c.lifespan * lifespanFactor(c)) })} · {t('recruit.wage', { n: wage({ rank: c.traits[1] === 'proud' ? 'inner' : 'outer', root: c.root, realm: 0, traits: c.traits }).toFixed(2) })}
                  </p>
                </div>
              </div>
              <div className="mt-1.5">
                <TraitBadges traits={c.traits} />
                {hasTrait(c, 'proud') && <p className="mt-0.5 text-xs text-cinnabar">{t('recruit.proud')}</p>}
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <InkButton className="flex-1 !px-2 text-xs tabular-nums" disabled={g.stones < recruitFee(c)} onClick={() => enlist(c.id, recruitFee(c), false)} data-testid="hire">
                  {t('recruit.hire', { n: recruitFee(c) })}
                </InkButton>
                {g.recruitTokens > 0 && (
                  <InkButton variant="primary" className="flex-1 !px-2 text-xs" onClick={() => enlist(c.id, 0, true)} data-testid="hire-token">
                    {t('recruit.token')}
                  </InkButton>
                )}
                <InkButton variant="ghost" className="!px-2 text-xs" onClick={() => update((state) => dismissCandidate(state, c.id))}>
                  {t('recruit.pass')}
                </InkButton>
              </div>
            </li>
          ))}
        </ul>
        {g.candidates.length === 0 && <p className="py-2 text-center text-xs text-smoke">{t('recruit.empty')}</p>}
        <div className="mt-2 grid grid-cols-1 gap-1.5">
          {ads.isAvailable('recruit-refresh') && (
            <InkButton variant="ghost" className="text-xs" onClick={freeRefresh} data-testid="refresh-ad">{t('recruit.refreshAd')}</InkButton>
          )}
          {g.recruitTokens > 0 && (
            <InkButton variant="ghost" className="text-xs" onClick={() => update(refreshWithToken)}>{t('recruit.refreshToken')}</InkButton>
          )}
        </div>
      </InkFrame>

      <InkFrame className="flex items-center gap-3">
        <RelicIcon id={g.relic} />
        <div className="min-w-0">
          <p className="font-serif text-sm font-bold">{t(`relic.${g.relic}.name`)}</p>
          <p className="text-xs text-smoke">{t(`relic.${g.relic}.desc`)}</p>
          {g.heirloom && <p className="text-xs text-jade">{t('relic.heirloom', { name: t(`relic.${g.heirloom}.name`) })}</p>}
          {g.legacy > 0 && <p className="text-xs tabular-nums text-jade">{t('relic.legacy', { n: g.legacy, p: g.legacy * 2 })}</p>}
        </div>
      </InkFrame>

      {trial && (
        <TribulationModal
          discipleId={trial}
          onClose={(attempted) => {
            setTrial(null)
            if (attempted) emit('tribulation:done')
          }}
        />
      )}
    </div>
  )
}
