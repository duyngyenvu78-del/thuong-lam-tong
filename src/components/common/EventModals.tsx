import { REALM_KEYS } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import { CRISIS_POWER, goEndless, lastStand, lastStandChance, legacyEarned, sectPower, succeed } from '../../systems/engine'
import { saveLegacy } from '../../systems/save'
import { living, masterOf } from '../../systems/tick'
import InkButton from './InkButton'
import Modal from './Modal'

/** Sự kiện lớn chặn thời gian: truyền vị, Đại Kiếp, diệt môn */
export default function EventModals({ onRestart }: { onRestart: () => void }) {
  const { t, game, update } = useStore()
  const g = game!
  const master = masterOf(g)

  if (g.ending === null && master.fallen)
    return (
      <Modal title={t('succession.title')} layer="z-[57]">
        <p className="mb-3 text-sm leading-relaxed">{t('succession.body', { name: discipleName(t, master) })}</p>
        <div className="grid gap-2">
          {living(g).map((d) => (
            <button
              key={d.id}
              type="button"
              data-testid={`heir-${d.id}`}
              onClick={() => {
                update((state) => succeed(state, d.id))
                playSfx('bell')
              }}
              className="flex items-center gap-3 rounded-md border border-gold bg-paper p-2 text-left"
            >
              <img src={discipleAvatar(d.portrait, d.gender)} alt="" className="size-11 shrink-0 rounded-full border border-gold-2" />
              <span className="min-w-0">
                <b className="block font-serif text-sm">{discipleName(t, d)}</b>
                <span className="text-xs text-smoke">{t('realm.layer', { realm: t(REALM_KEYS[d.realm]), n: d.layer })} · {t(`root.${d.root}`)}</span>
              </span>
            </button>
          ))}
        </div>
      </Modal>
    )

  if (!g.ending) return null
  const points = legacyEarned(g)
  const restart = () => {
    saveLegacy({ points: g.legacy + points, heirloom: g.ending === 'victory' ? g.relic : g.heirloom })
    onRestart()
  }

  return (
    <Modal title={t(`ending.${g.ending}.title`)} layer="z-[57]">
      <p className="mb-3 text-sm leading-relaxed" data-testid={`ending-${g.ending}`}>{t(`ending.${g.ending}.body`)}</p>
      <div className="grid gap-2">
        {g.ending === 'victory' && (
          <>
            <InkButton variant="primary" onClick={() => update(goEndless)} data-testid="endless">{t('ending.endless')}</InkButton>
            <InkButton onClick={restart} data-testid="restart">{t('ending.newGamePlus', { relic: t(`relic.${g.relic}.name`), n: points })}</InkButton>
          </>
        )}
        {g.ending === 'crisis' && (
          <>
            <p className="text-center text-sm tabular-nums">{t('ending.power', { a: sectPower(g), b: CRISIS_POWER, n: Math.round(lastStandChance(g) * 100) })}</p>
            <InkButton
              variant="primary"
              data-testid="last-stand"
              onClick={() => {
                playSfx('thunder')
                update(lastStand)
              }}
            >
              {t('ending.lastStand')}
            </InkButton>
          </>
        )}
        {g.ending !== 'victory' && (
          <InkButton onClick={restart} data-testid="restart">{t('ending.refound', { n: points })}</InkButton>
        )}
      </div>
    </Modal>
  )
}
