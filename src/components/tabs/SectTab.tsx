import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { SPEND_CONFIRM_OVER } from '../../data/config'
import { ITEM_BY_ID } from '../../data/items'
import { layerNeed, REALM_KEYS } from '../../data/realms'
import { discipleName, formatNumber, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import { arrayCost, assistToPeak, upgradeArray } from '../../systems/engine'
import { isReadyForTribulation } from '../../systems/tick'
import type { GameState, TabId } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import TribulationModal from '../common/TribulationModal'
import { RelicIcon } from '../screens/RelicIcon'

/** Việc nên làm: chọn theo trạng thái hiện tại */
function suggestion(g: GameState): { key: string; tab: TabId } {
  const master = g.disciples.find((d) => d.isMaster)!
  if (g.arrayLevel === 0) return { key: 'todo.array', tab: 'sect' }
  if (isReadyForTribulation(master)) return { key: 'todo.tribulation', tab: 'sect' }
  if (!master.weapon && Object.keys(g.inventory).some((id) => ITEM_BY_ID[id].category === 'equipment')) return { key: 'todo.equip', tab: 'inventory' }
  if (g.recruitTokens > 0) return { key: 'todo.recruit', tab: 'lineage' }
  if (!g.disciples.some((d) => d.training)) return { key: 'todo.train', tab: 'lineage' }
  return { key: 'todo.explore', tab: 'realm' }
}

export default function SectTab({ go }: { go: (tab: TabId) => void }) {
  const { t, game, update, emit, settings, confirm, toast } = useStore()
  const g = game!
  const [trial, setTrial] = useState(false)
  const master = g.disciples.find((d) => d.isMaster)!
  const need = layerNeed(master.realm, master.layer)
  const cost = arrayCost(g.arrayLevel)
  const ready = isReadyForTribulation(master)
  const assist = !ready && !g.ftue.completed && g.ftue.step === 5 && master.realm === 0
  const todo = suggestion(g)

  const upgrade = async () => {
    if (settings.confirmSpend && cost > SPEND_CONFIRM_OVER && !(await confirm({ title: t('array.name'), body: t('common.spend', { n: cost }) }))) return
    if (update(upgradeArray)) {
      playSfx('bell')
      emit('array:upgraded')
    } else toast(t('common.notEnough'))
  }

  return (
    <div className="grid h-full content-start gap-3 overflow-y-auto p-3">
      <button type="button" className="text-left" data-ftue-target="todo-card" data-testid="todo" onClick={() => go(todo.tab)}>
        <InkFrame className="flex items-center gap-2 !border-cinnabar/70 px-4">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-cinnabar">{t('todo.title')}</span>
            <span className="text-sm">{t(todo.key)}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-gold-2" />
        </InkFrame>
      </button>
      <InkFrame>
        <div className="flex items-center gap-3">
          <img src={discipleAvatar(master.portrait)} alt="" className="size-16 shrink-0 rounded-full border border-gold-2" />
          <div className="min-w-0 flex-1">
            <p className="font-serif font-bold">{discipleName(t, master)}</p>
            <p className="text-xs text-smoke">{t('realm.layer', { realm: t(REALM_KEYS[master.realm]), n: master.layer })}</p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2 ring-1 ring-gold/60">
              <div className="h-full bg-jade-2" style={{ width: `${Math.min(100, (master.cultivation / need) * 100)}%` }} />
            </div>
            <p className="mt-0.5 text-xs tabular-nums text-smoke">{t('stat.cultivation')} {formatNumber(master.cultivation)}/{formatNumber(need)}</p>
          </div>
        </div>
        {master.realm === 0 ? (
          <InkButton
            variant="primary"
            className="mt-2 w-full"
            data-ftue-target="breakthrough"
            data-testid="breakthrough"
            disabled={!ready && !assist}
            onClick={() => (ready ? setTrial(true) : update(assistToPeak))}
          >
            {t(assist ? 'trib.assist' : ready ? 'trib.open' : 'trib.notReady')}
          </InkButton>
        ) : (
          <p className="mt-2 text-center text-xs text-jade">{t('trib.nextLater')}</p>
        )}
      </InkFrame>
      <InkFrame>
        <p className="font-serif font-bold">{t('array.name')} · {t('array.level', { n: g.arrayLevel })}</p>
        <p className="mb-2 text-xs text-smoke">{t('array.desc')}</p>
        <InkButton className="w-full tabular-nums" disabled={g.stones < cost} onClick={upgrade} data-ftue-target="upgrade-array" data-testid="upgrade">
          {t('array.upgrade', { n: cost })}
        </InkButton>
      </InkFrame>
      <InkFrame className="flex items-center gap-3">
        <RelicIcon id={g.relic} />
        <div>
          <p className="font-serif text-sm font-bold">{t(`relic.${g.relic}.name`)}</p>
          <p className="text-xs text-smoke">{t(`relic.${g.relic}.desc`)}</p>
        </div>
      </InkFrame>
      {trial && (
        <TribulationModal
          onClose={(attempted) => {
            setTrial(false)
            if (attempted) emit('tribulation:done')
          }}
        />
      )}
    </div>
  )
}
