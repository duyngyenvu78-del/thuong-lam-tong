import { Flame, Plus } from 'lucide-react'
import { REALM_KEYS } from '../../data/realms'
import { SHRINE_SLOTS } from '../../data/traits'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import { toggleShrine } from '../../systems/engine'
import { auraOf, auras } from '../../systems/tick'
import type { Ancestor } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import { traitTone } from '../common/TraitBadges'

/** Hai dòng bia ký: ổn định theo linh vị, đổi theo cách ra đi và chức vị */
function epitaph(a: Ancestor) {
  const seed = [...a.id].reduce((s, c) => s + c.charCodeAt(0), a.year + a.portrait)
  const senior = a.rank === 'master' || a.rank === 'elder'
  return [`epitaph.${a.cause}.${seed % 3}`, `epitaph.${senior ? 'senior' : 'junior'}.${seed % 3}`]
}

export default function Shrine() {
  const { t, game, update, toast } = useStore()
  const g = game!
  const total = auras(g)
  const chosen = g.shrineSlotIds.map((id) => g.ancestors.find((a) => a.id === id)).filter((a) => !!a)
  const auraText = (a: Ancestor) => t(`aura.${auraOf(a).kind}`, { n: auraOf(a).value })

  const toggle = (id: string) => {
    if (update((s) => toggleShrine(s, id))) playSfx('bell')
    else toast(t('shrine.full', { n: SHRINE_SLOTS }))
  }

  return (
    <div className="h-full overflow-y-auto p-3 pb-6" data-testid="shrine">
      <InkFrame className="mb-3 !border-cinnabar/60">
        <p className="mb-2 flex items-center justify-center gap-2 font-serif font-bold text-cinnabar">
          <Flame className="size-4 shrink-0" /> {t('shrine.altar')}
        </p>
        <div className="grid grid-cols-3 gap-2" data-testid="altar">
          {Array.from({ length: SHRINE_SLOTS }, (_, i) => {
            const a = chosen[i]
            return a ? (
              <button key={a.id} type="button" onClick={() => toggle(a.id)} className="flex min-w-0 flex-col items-center rounded-md border border-gold-2 bg-paper-2 p-1 text-center" data-testid="altar-filled">
                <img src={discipleAvatar(a.portrait, a.gender, true)} alt="" className="size-12 rounded-full border-2 border-gold" />
                <span className="font-serif text-xs leading-tight font-bold">{discipleName(t, a)}</span>
                <span className="text-[0.625rem] leading-tight text-jade">{auraText(a)}</span>
              </button>
            ) : (
              <div key={i} className="grid min-h-24 place-items-center rounded-md border border-dashed border-gold-2/70 text-smoke">
                <Plus className="size-5" aria-label={t('shrine.empty')} />
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-center text-xs tabular-nums" data-testid="aura-total">
          {chosen.length
            ? (['trial', 'damage', 'cultivation', 'income'] as const)
                .filter((k) => total[k] > 0)
                .map((k) => t(`aura.${k}`, { n: Math.round(total[k] * 100) }))
                .join(' · ')
            : t('shrine.hint')}
        </p>
      </InkFrame>
      {g.ancestors.length === 0 && <p className="py-6 text-center text-sm text-smoke">{t('shrine.none')}</p>}
      <ul className="grid gap-2">
        {g.ancestors.map((a) => {
          const on = g.shrineSlotIds.includes(a.id)
          return (
            <li key={a.id}>
              <InkFrame className={on ? '!border-gold-2 ring-2 ring-gold/60' : ''}>
                <div className="flex items-center gap-2" data-testid="ancestor">
                  <img src={discipleAvatar(a.portrait, a.gender, true)} alt="" className="size-14 shrink-0 rounded-full border border-gold-2" />
                  <div className="min-w-0 text-xs">
                    <p className="font-serif text-sm font-bold">{discipleName(t, a)}</p>
                    <p className="text-cinnabar">{t(`rank.${a.rank}`)} · {t('lineage.generation', { n: a.generation })}</p>
                    <p className="text-jade">{t('realm.layer', { realm: t(REALM_KEYS[a.realm]), n: a.layer })} · {t('shrine.trials', { n: a.trials })}</p>
                    {a.lifespan > 0 && <p className="tabular-nums text-smoke">{t('stat.years', { a: a.age, b: a.lifespan })}</p>}
                  </div>
                </div>
                <div className="my-2 border-y border-gold/40 py-1 text-center font-serif text-xs italic">
                  {epitaph(a).map((key) => (
                    <p key={key}>{t(key)}</p>
                  ))}
                </div>
                <p className="mb-1.5 flex flex-wrap items-center justify-center gap-1 text-xs">
                  {a.traits.map((id) => (
                    <span key={id} className={`rounded border px-1 font-bold ${traitTone(id)}`}>{t(`trait.${id}.name`)}</span>
                  ))}
                  <span className="text-jade">{auraText(a)}</span>
                </p>
                <InkButton className="w-full" variant={on ? 'ghost' : 'jade'} onClick={() => toggle(a.id)} data-testid={`enshrine-${a.id}`}>
                  {t(on ? 'shrine.remove' : 'shrine.place')}
                </InkButton>
              </InkFrame>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
