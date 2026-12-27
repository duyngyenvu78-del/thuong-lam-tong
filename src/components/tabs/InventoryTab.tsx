import { FlaskConical, Leaf, Scroll, Sword } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SPEND_CONFIRM_OVER } from '../../data/config'
import { CATEGORIES, ELEMENTS, ITEMS, type ItemDef } from '../../data/items'
import { useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { buyItem, equip, unequip, useQiPill as consumeQiPill } from '../../systems/engine'
import type { Element, ItemCategory } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'

const ICONS = { technique: Scroll, equipment: Sword, pill: FlaskConical, material: Leaf }

export default function InventoryTab() {
  const { t, game, update, emit, settings, confirm, toast } = useStore()
  const g = game!
  const [mode, setMode] = useState<'bag' | 'shop'>('bag')
  const [category, setCategory] = useState<ItemCategory>('equipment')
  const [element, setElement] = useState<Element | 'all'>('all')
  const master = g.disciples.find((d) => d.isMaster)!
  const equipLesson = !g.ftue.completed && g.ftue.step === 4

  useEffect(() => {
    if (!equipLesson) return
    setMode('bag')
    setCategory('equipment')
    setElement('all')
  }, [equipLesson])

  const items = ITEMS.filter(
    (i) => i.category === category && (element === 'all' || i.element === element) && (mode === 'shop' || g.inventory[i.id]),
  )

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
        <InkButton disabled={g.stones < item.price} onClick={() => buy(item)} data-testid={`buy-${item.id}`} className="shrink-0 tabular-nums">
          {t('inventory.buy', { n: item.price })}
        </InkButton>
      )
    if (item.category === 'equipment')
      return (
        <InkButton
          className="shrink-0"
          data-ftue-target={`equip-${item.id}`}
          data-testid={`equip-${item.id}`}
          onClick={() => {
            update((state) => equip(state, item.id))
            emit('equip:done')
          }}
        >
          {t('inventory.equip')}
        </InkButton>
      )
    if (item.id === 'qiPill')
      return (
        <InkButton className="shrink-0" onClick={() => update(consumeQiPill)}>
          {t('inventory.use')}
        </InkButton>
      )
    return null
  }

  const chip = 'min-h-9 rounded-md border border-gold/60 text-xs'

  return (
    <div className="grid h-full content-start gap-2.5 overflow-y-auto p-3">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-gold-2 bg-paper-2 p-1">
        {(['bag', 'shop'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} data-testid={`mode-${m}`} className={`min-h-10 rounded-md text-sm font-bold ${mode === m ? 'bg-jade text-paper' : 'text-smoke'}`}>
            {t(`inventory.${m}`)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2" data-testid="categories">
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c]
          return (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={`flex min-h-12 items-center justify-center gap-2 rounded-md border px-1 text-sm font-medium ${category === c ? 'border-cinnabar bg-cinnabar text-paper' : 'border-gold/60 bg-paper'}`}>
              <Icon className="size-4 shrink-0" />
              {t(`category.${c}`)}
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {(['all', ...ELEMENTS] as const).map((e) => (
          <button key={e} type="button" aria-pressed={element === e} onClick={() => setElement(e)} data-testid={`element-${e}`} className={`${chip} ${element === e ? 'bg-jade text-paper' : 'bg-paper'}`}>
            {t(`element.${e}`)}
          </button>
        ))}
      </div>
      {mode === 'bag' && category === 'equipment' && master.weapon && (
        <InkFrame className="flex items-center gap-2 !border-jade">
          <p className="min-w-0 flex-1 text-sm">
            <span className="block text-xs text-smoke">{t('inventory.equipped')}</span>
            <b className="font-serif">{t(`item.${master.weapon}.name`)}</b>
          </p>
          <InkButton variant="ghost" onClick={() => update(unequip)}>{t('inventory.unequip')}</InkButton>
        </InkFrame>
      )}
      {items.length === 0 && <p className="py-6 text-center text-sm text-smoke">{t('inventory.empty')}</p>}
      {items.map((item) => (
        <InkFrame key={item.id} className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-serif text-sm font-bold">
              {t(`item.${item.id}.name`)}
              {mode === 'bag' && <span className="ml-1 tabular-nums text-jade">×{g.inventory[item.id]}</span>}
            </p>
            <p className="text-xs text-smoke">
              {item.element ? `${t(`element.${item.element}`)} · ` : ''}
              {t(`item.${item.id}.desc`)}
            </p>
          </div>
          {action(item)}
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
