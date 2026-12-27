import { FlaskConical, Leaf, Scroll, Sword } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SPEND_CONFIRM_OVER } from '../../data/config'
import { CATEGORIES, ELEMENTS, ITEMS, type ItemDef } from '../../data/items'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { buyItem, equip, pillBoost, sellItem, sellPrice, toggleJunk, unequip, usePillOn as givePill } from '../../systems/engine'
import { living, masterOf } from '../../systems/tick'
import type { Element, ItemCategory, Slot } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'

const ICONS = { technique: Scroll, equipment: Sword, pill: FlaskConical, material: Leaf }
type Scope = 'fit' | 'owned' | 'all'

export default function InventoryTab({ focusId }: { focusId?: string }) {
  const { t, game, update, emit, settings, confirm, toast } = useStore()
  const g = game!
  const [mode, setMode] = useState<'bag' | 'shop'>('bag')
  const [category, setCategory] = useState<ItemCategory>('equipment')
  const [element, setElement] = useState<Element | 'all'>('all')
  const [scope, setScope] = useState<Scope>('owned')
  const [who, setWho] = useState(focusId ?? masterOf(g).id)
  const person = living(g).find((d) => d.id === who) ?? masterOf(g)
  const equipLesson = !g.ftue.completed && g.ftue.step === 4

  useEffect(() => {
    if (!equipLesson) return
    setMode('bag')
    setCategory('equipment')
    setElement('all')
    setScope('owned')
    setWho(masterOf(g).id)
  }, [equipLesson])

  const fits = (i: ItemDef) => i.element === null || i.element === person.element
  const items = ITEMS.filter(
    (i) =>
      i.category === category &&
      (element === 'all' || i.element === element) &&
      (scope === 'all' || (scope === 'fit' ? fits(i) && (mode === 'shop' || g.inventory[i.id]) : g.inventory[i.id])),
  )
  const slots: Slot[] = category === 'equipment' ? ['weapon', 'armor'] : category === 'technique' ? ['technique'] : []

  const switchMode = (m: 'bag' | 'shop') => {
    setMode(m)
    setScope(m === 'bag' ? 'owned' : 'all')
  }

  const buy = async (item: ItemDef) => {
    const body = t('common.spend', { n: item.price })
    if (settings.confirmSpend && item.price > SPEND_CONFIRM_OVER && !(await confirm({ title: t(`item.${item.id}.name`), body }))) return
    if (update((state) => buyItem(state, item.id))) {
      playSfx('bell')
      toast(t('inventory.bought', { item: t(`item.${item.id}.name`) }))
    } else toast(t('common.notEnough'))
  }

  const action = (item: ItemDef) => {
    if (mode === 'shop')
      return (
        <InkButton disabled={g.stones < item.price} onClick={() => buy(item)} data-testid={`buy-${item.id}`} className="tabular-nums">
          {t('inventory.buy', { n: item.price })}
        </InkButton>
      )
    if (!g.inventory[item.id]) return null
    return (
      <>
        {item.slot && (
          <InkButton
            data-ftue-target={`equip-${item.id}`}
            data-testid={`equip-${item.id}`}
            onClick={() => {
              update((state) => equip(state, person.id, item.id))
              emit('equip:done')
            }}
          >
            {t(item.slot === 'technique' ? 'inventory.learn' : 'inventory.equip')}
          </InkButton>
        )}
        {(item.id === 'qiPill' || item.id === 'longevityPill') && (
          <InkButton onClick={() => update((state) => givePill(state, person.id, item.id))} data-testid={`use-${item.id}`}>{t('inventory.use')}</InkButton>
        )}
        <InkButton variant="ghost" className="tabular-nums" onClick={() => update((state) => sellItem(state, item.id))} data-testid={`sell-${item.id}`}>
          {t('inventory.sell', { n: sellPrice(item.id) })}
        </InkButton>
        <InkButton variant={g.junk.includes(item.id) ? 'jade' : 'ghost'} aria-pressed={g.junk.includes(item.id)} onClick={() => update((state) => toggleJunk(state, item.id))} data-testid={`junk-${item.id}`}>
          {t(g.junk.includes(item.id) ? 'inventory.junkOn' : 'inventory.junk')}
        </InkButton>
      </>
    )
  }

  const effect = (item: ItemDef) => {
    if (item.category === 'equipment') return t(item.slot === 'armor' ? 'item.effect.armor' : 'item.effect.weapon', { n: item.power! })
    if (item.category === 'technique') return t('item.effect.technique', { n: item.power! })
    if (item.id === 'qiPill') return t('item.effect.qi', { n: Math.round(100 * pillBoost(g, person)) })
    if (item.id === 'longevityPill') return t('item.effect.longevity', { n: Math.round(10 * pillBoost(g, person)) })
    return t(`item.${item.id}.desc`)
  }

  const chip = 'min-h-9 rounded-md border border-gold/60 text-xs'

  return (
    <div className="grid h-full grid-cols-1 content-start gap-2.5 overflow-y-auto p-3 pb-6">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-gold-2 bg-paper-2 p-1">
        {(['bag', 'shop'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => switchMode(m)} data-testid={`mode-${m}`} className={`min-h-10 rounded-md text-sm font-bold ${mode === m ? 'bg-jade text-paper' : 'text-smoke'}`}>
            {t(`inventory.${m}`)}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <span className="shrink-0 text-smoke">{t('inventory.for')}</span>
        <select value={person.id} onChange={(e) => setWho(e.target.value)} data-testid="bag-person" className="min-h-10 min-w-0 flex-1 rounded-md border border-gold-2 bg-paper px-2 font-serif">
          {living(g).map((d) => (
            <option key={d.id} value={d.id}>{discipleName(t, d)} · {t(`element.${d.element}`)}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2" data-testid="categories">
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c]
          return (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} data-testid={`category-${c}`} className={`flex min-h-12 items-center justify-center gap-2 rounded-md border px-1 text-sm font-medium ${category === c ? 'border-cinnabar bg-cinnabar text-paper' : 'border-gold/60 bg-paper'}`}>
              <Icon className="size-4 shrink-0" />
              {t(`category.${c}`)}
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-3 gap-1">
        {(['fit', 'owned', 'all'] as const).map((s) => (
          <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)} data-testid={`scope-${s}`} className={`${chip} ${scope === s ? 'bg-jade text-paper' : 'bg-paper'}`}>
            {t(`inventory.scope.${s}`)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {(['all', ...ELEMENTS] as const).map((e) => (
          <button key={e} type="button" aria-pressed={element === e} onClick={() => setElement(e)} data-testid={`element-${e}`} className={`${chip} ${element === e ? 'bg-jade text-paper' : 'bg-paper'}`}>
            {t(`element.${e}`)}
          </button>
        ))}
      </div>
      {mode === 'bag' &&
        slots.map((slot) => {
          const id = person[slot]
          return id ? (
            <InkFrame key={slot} className="flex items-center gap-2 !border-jade">
              <p className="min-w-0 flex-1 text-sm">
                <span className="block text-xs text-smoke">{t('inventory.wornBy', { name: discipleName(t, person), slot: t(`stat.${slot}`) })}</span>
                <b className="font-serif">{t(`item.${id}.name`)}</b>
              </p>
              <InkButton variant="ghost" onClick={() => update((state) => unequip(state, person.id, slot))} data-testid={`unequip-${slot}`}>{t('inventory.unequip')}</InkButton>
            </InkFrame>
          ) : null
        })}
      {items.length === 0 && <p className="py-6 text-center text-sm text-smoke">{t('inventory.empty')}</p>}
      {items.map((item) => (
        <InkFrame key={item.id} className={mode === 'bag' && !g.inventory[item.id] ? 'opacity-60' : ''}>
          <p className="font-serif text-sm font-bold">
            {t(`item.${item.id}.name`)}
            <span className="ml-1 tabular-nums text-jade">×{g.inventory[item.id] ?? 0}</span>
          </p>
          <p className="text-xs text-smoke">{effect(item)}</p>
          <p className="my-1 flex flex-wrap gap-1 text-[0.625rem] font-bold">
            <span className="rounded border border-gold-2 px-1">{item.element ? t(`element.${item.element}`) : t('inventory.universal')}</span>
            {item.slot && item.element === person.element && <span className="rounded bg-jade px-1 text-paper">{t('inventory.affinity')}</span>}
          </p>
          <div className="flex flex-wrap justify-end gap-1.5">{action(item)}</div>
        </InkFrame>
      ))}
      {mode === 'bag' && category === 'material' && g.recruitTokens > 0 && (
        <InkFrame className="text-sm">
          <b className="font-serif">{t('item.recruitToken.name')}</b> <span className="tabular-nums text-jade">×{g.recruitTokens}</span>
        </InkFrame>
      )}
    </div>
  )
}
