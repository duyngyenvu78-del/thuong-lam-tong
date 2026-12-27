import { useState } from 'react'
import { NAME_MAX, NAME_MIN } from '../../data/config'
import { RELICS } from '../../data/story'
import { useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { createNewGame } from '../../systems/engine'
import type { RelicId } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import { RelicIcon } from './RelicIcon'

export default function SectCreationScreen({ onCreated }: { onCreated: () => void }) {
  const { t, replaceGame } = useStore()
  // null = chưa sửa: giữ tên mặc định và đổi theo ngôn ngữ
  const [sect, setSect] = useState<string | null>(null)
  const [master, setMaster] = useState<string | null>(null)
  const [relic, setRelic] = useState<RelicId>('sword')
  const fields = [
    { id: 'sect', value: sect, set: setSect, fallback: t('default.sectName') },
    { id: 'master', value: master, set: setMaster, fallback: t('name.master') },
  ]
  const valid = (v: string) => [...v.trim()].length >= NAME_MIN && [...v.trim()].length <= NAME_MAX
  const ok = fields.every((f) => valid(f.value ?? f.fallback))

  const enter = () => {
    const custom = (v: string | null, fallback: string) => (v && v.trim() !== fallback ? v.trim() : '')
    const game = createNewGame(custom(sect, fields[0].fallback), '', relic)
    const name = custom(master, fields[1].fallback)
    if (name) game.disciples[0].name = name
    else delete game.disciples[0].name
    replaceGame(game)
    playSfx('bell')
    onCreated()
  }

  return (
    <div className="paper animate-ink h-full overflow-y-auto px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      <h2 className="text-center text-xl font-bold text-jade">{t('create.title')}</h2>
      <p className="mt-1 mb-4 text-center text-sm text-smoke">{t('create.intro')}</p>
      {fields.map((f) => {
        const value = f.value ?? f.fallback
        return (
          <label key={f.id} className="mb-3 block text-sm font-medium">
            {t(`create.${f.id}`)}
            <input
              data-testid={`input-${f.id}`}
              value={value}
              maxLength={NAME_MAX}
              onChange={(e) => f.set(e.target.value)}
              aria-invalid={!valid(value)}
              className="mt-1 block min-h-11 w-full rounded-md border border-gold-2 bg-paper px-3 font-serif text-base"
            />
            {!valid(value) && <span className="text-xs text-cinnabar">{t('create.nameError', { min: NAME_MIN, max: NAME_MAX })}</span>}
          </label>
        )
      })}
      <p className="mt-4 mb-2 text-sm font-medium">{t('create.relic')}</p>
      <div className="grid gap-2" role="radiogroup">
        {RELICS.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={relic === id} data-testid={`relic-${id}`} onClick={() => setRelic(id)} className="text-left">
            <InkFrame className={`flex items-center gap-3 ${relic === id ? 'border-2 !border-cinnabar ring-2 ring-gold/60' : ''}`}>
              <RelicIcon id={id} />
              <span>
                <span className="block font-serif font-bold">{t(`relic.${id}.name`)}</span>
                <span className="text-xs text-smoke">{t(`relic.${id}.desc`)}</span>
              </span>
            </InkFrame>
          </button>
        ))}
      </div>
      <InkButton variant="primary" className="mt-4 min-h-14 w-full" disabled={!ok} onClick={enter} data-testid="enter">
        <span className="font-serif text-lg font-bold">{t('create.enter')}</span>
      </InkButton>
    </div>
  )
}
