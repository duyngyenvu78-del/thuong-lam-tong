import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { attemptTribulation, tribulationChance } from '../../systems/engine'
import InkButton from './InkButton'
import Modal from './Modal'

export default function TribulationModal({ onClose }: { onClose: (attempted: boolean) => void }) {
  const { t, game, update } = useStore()
  const [usePill, setUsePill] = useState(false)
  const [phase, setPhase] = useState<'ready' | 'storm' | 'win' | 'lose'>('ready')
  const pills = game!.inventory.foundationPill ?? 0
  const chance = Math.round(tribulationChance(game!, usePill && pills > 0) * 100)

  useEffect(() => {
    if (phase !== 'storm') return
    playSfx('thunder')
    const again = setTimeout(() => playSfx('thunder'), 1100)
    const end = setTimeout(() => {
      const success = update((g) => attemptTribulation(g, usePill))
      playSfx(success ? 'bell' : 'wood')
      setPhase(success ? 'win' : 'lose')
    }, 2400)
    return () => {
      clearTimeout(again)
      clearTimeout(end)
    }
  }, [phase, update, usePill])

  const done = phase === 'win' || phase === 'lose'
  return (
    <Modal title={t('trib.title')} onClose={phase === 'ready' ? () => onClose(false) : undefined}>
      <div className="relative mb-3 h-36 overflow-hidden rounded-md bg-splash">
        <svg viewBox="0 0 320 140" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <path d="M0 40Q60 5 120 32T240 26T320 30V0H0Z" fill="#5E6B66" opacity=".8" />
          <path d="M0 140L90 80l40 30 40-34 55 44 40-24 55 44z" fill="#1F4A42" />
          <circle cx="170" cy="72" r="5" fill="#F5EFE4" />
          <path d="M170 77v20m-9-13h18m-9 13l-8 10m8-10l8 10" stroke="#F5EFE4" strokeWidth="2" fill="none" />
          {phase === 'storm' && (
            <g stroke="#f3dc9a" strokeWidth="3" fill="none" className="animate-bolt">
              <path d="M150 18l18 22-10 4 14 26" />
              <path d="M230 24l-20 26 12 3-28 30" />
              <path d="M80 26l22 20-10 6 40 28" />
            </g>
          )}
          {phase === 'win' && <circle cx="170" cy="88" r="34" fill="none" stroke="#C5A265" strokeWidth="2" opacity=".9" />}
        </svg>
      </div>
      {done ? (
        <>
          <p className="mb-3 text-sm leading-relaxed" data-testid="trib-result">{t(`trib.${phase}`)}</p>
          <InkButton className="w-full" onClick={() => onClose(true)} data-testid="trib-close">{t('common.continue')}</InkButton>
        </>
      ) : (
        <>
          <p className="mb-2 text-sm">{t('trib.body')}</p>
          <p className="mb-2 text-center text-2xl font-bold tabular-nums text-cinnabar">{t('trib.chance', { n: chance })}</p>
          <label className="mb-3 flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-jade" checked={usePill && pills > 0} disabled={!pills || phase === 'storm'} onChange={(e) => setUsePill(e.target.checked)} data-testid="use-pill" />
            {t('trib.usePill', { n: pills })}
          </label>
          <InkButton variant="primary" className="w-full" disabled={phase === 'storm'} onClick={() => setPhase('storm')} data-testid="trib-go">
            {t(phase === 'storm' ? 'trib.storm' : 'trib.go')}
          </InkButton>
        </>
      )}
    </Modal>
  )
}
