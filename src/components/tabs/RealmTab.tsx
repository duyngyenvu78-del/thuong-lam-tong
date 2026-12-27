import { Lock } from 'lucide-react'
import { useState } from 'react'
import { REALM_KEYS, ZONES } from '../../data/realms'
import { useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { explore, overRealmFactor, winChance, type ExploreResult } from '../../systems/engine'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import Modal from '../common/Modal'

export default function RealmTab() {
  const { t, game, update, emit } = useStore()
  const g = game!
  const [result, setResult] = useState<ExploreResult | null>(null)
  const master = g.disciples.find((d) => d.isMaster)!
  const tutorial = !g.ftue.completed && g.ftue.step === 3
  const wait = tutorial ? 0 : Math.ceil((g.exploreReadyAt - Date.now()) / 1000)

  const run = (zone: string) => {
    const out = update((state) => explore(state, zone, tutorial))!
    playSfx(out.win ? 'bell' : 'thunder')
    setResult(out)
  }

  return (
    <div className="grid h-full content-start gap-3 overflow-y-auto p-3">
      <p className="rounded-md border border-gold/50 bg-paper-2 p-2 text-xs">{t('zone.rule')}</p>
      {ZONES.map((z) => (
        <InkFrame key={z.id} className={z.locked ? 'opacity-60' : ''}>
          <p className="flex items-center gap-2 font-serif font-bold">
            {z.locked && <Lock className="size-4" />}
            {t(`zone.${z.id}.name`)}
          </p>
          <p className="text-xs text-smoke">{t(`zone.${z.id}.desc`)}</p>
          {z.locked ? (
            <p className="mt-1 text-xs text-cinnabar">{t('zone.locked')}</p>
          ) : (
            <>
              <p className="my-1 text-xs tabular-nums">
                {t('zone.info', { realm: t(REALM_KEYS[z.realm]), n: Math.round(winChance(g, z.realm) * 100), lt: z.reward })}
              </p>
              {overRealmFactor(master.realm, z.realm) < 1 && <p className="mb-1 text-xs font-bold text-cinnabar">{t('zone.reduced')}</p>}
              <InkButton variant="primary" className="w-full" disabled={wait > 0} onClick={() => run(z.id)} data-ftue-target={`explore-${z.id}`} data-testid={`explore-${z.id}`}>
                {wait > 0 ? t('zone.resting', { n: wait }) : t('zone.send')}
              </InkButton>
            </>
          )}
        </InkFrame>
      ))}
      {result && (
        <Modal
          title={t(result.win ? 'zone.win' : 'zone.lose')}
          onClose={() => {
            setResult(null)
            emit('explore:done')
          }}
        >
          <ul className="mb-3 grid gap-1 text-sm" data-testid="loot">
            <li className="tabular-nums">+{result.stones} {t('common.stones')}</li>
            {result.items.map((id) => (
              <li key={id} className="font-medium text-jade">+1 {t(`item.${id}.name`)}</li>
            ))}
            {result.reduced && <li className="text-cinnabar">{t('zone.reduced')}</li>}
          </ul>
          <InkButton
            className="w-full"
            data-testid="loot-close"
            onClick={() => {
              setResult(null)
              emit('explore:done')
            }}
          >
            {t('common.continue')}
          </InkButton>
        </Modal>
      )}
    </div>
  )
}
