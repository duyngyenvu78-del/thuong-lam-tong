import { useEffect, useState } from 'react'
import { REALM_KEYS } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import { attemptTribulation, boltCount, deathRisk, MIN_HP_FOR_TRIAL, pillChance, tribulationChance, type TrialResult } from '../../systems/engine'
import type { Disciple } from '../../types/game'
import InkButton from './InkButton'
import Modal from './Modal'

const BOLTS = ['M160 0l18 34-12 4 14 40', 'M96 0l8 30-14 6 46 44', 'M232 0l-22 36 14 4-36 42', 'M52 0l34 46-10 6 62 36', 'M284 0l-40 44 12 6-74 36']
const STRIKE_MS = 700

export default function TribulationModal({ discipleId, onClose }: { discipleId: string; onClose: (attempted: boolean) => void }) {
  const { t, game, update } = useStore()
  const g = game!
  // Chụp lại người độ kiếp: nếu vẫn lạc vẫn còn tên để hiển thị
  const [before] = useState<Disciple>(() => g.disciples.find((d) => d.id === discipleId)!)
  const now = g.disciples.find((d) => d.id === discipleId)
  const [usePill, setUsePill] = useState(() => (g.inventory.foundationPill ?? 0) > 0 && g.ftue.completed === false)
  const [useTalisman, setUseTalisman] = useState(false)
  const [phase, setPhase] = useState<'ready' | 'storm' | TrialResult>('ready')
  const [strike, setStrike] = useState(0)
  const bolts = boltCount(before.realm)
  const pills = g.inventory.foundationPill ?? 0
  const talismans = g.inventory.heartTalisman ?? 0
  const pill = usePill && pills > 0
  const talisman = useTalisman && talismans > 0
  // Đang được hướng dẫn thì không chặn vì thương tích, tránh kẹt bước 5
  const weak = before.hp < MIN_HP_FOR_TRIAL && g.ftue.completed

  useEffect(() => {
    if (phase !== 'storm') return
    if (strike < bolts) {
      playSfx('thunder')
      const next = setTimeout(() => setStrike(strike + 1), STRIKE_MS)
      return () => clearTimeout(next)
    }
    const result = update((state) => attemptTribulation(state, discipleId, pill, talisman)) ?? 'lose'
    playSfx(result === 'win' ? 'bell' : 'wood')
    setPhase(result)
  }, [phase, strike, bolts, update, discipleId, pill, talisman])

  const done = phase !== 'ready' && phase !== 'storm'
  const name = discipleName(t, before)
  const option = (id: string, label: string, count: number, checked: boolean, set: (v: boolean) => void) => (
    <label className="flex min-h-10 items-center gap-2 rounded-md border border-gold/40 px-2 text-sm">
      <input type="checkbox" className="size-5 shrink-0 accent-gold" checked={checked} disabled={!count || phase === 'storm'} onChange={(e) => set(e.target.checked)} data-testid={id} />
      <span>{label}</span>
    </label>
  )

  return (
    <Modal title={t('trib.titleV2', { name })} onClose={phase === 'ready' ? () => onClose(false) : undefined} dark>
      <div className={`relative mb-3 h-44 overflow-hidden rounded-md bg-ink`}>
        <svg viewBox="0 0 320 180" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <rect width="320" height="180" fill={phase === 'win' ? '#2D665B' : '#101f1c'} />
          <g fill="#31464f">
            <path className="animate-drift" d="M-30 30q30-30 70-8q30-28 80-4q40-30 90 0q40-20 70 4q40-10 60 20v-50h-370z" />
            <path className="animate-drift" style={{ animationDuration: '25s', animationDirection: 'alternate-reverse' }} opacity=".7" d="M-30 52q40-24 80-4q40-20 90 0q50-24 90 2q40-22 120 4v-60h-380z" />
          </g>
          {phase === 'storm' && strike < bolts && (
            <g key={strike} stroke="#f3dc9a" strokeWidth="3.5" fill="none" className="animate-bolt">
              <path d={BOLTS[strike]} />
              <rect width="320" height="180" fill="#f3dc9a" stroke="none" opacity=".12" />
            </g>
          )}
          <path d="M0 180L80 122l40 24 40-30 50 40 40-22 70 46z" fill="#1F4A42" />
          {phase === 'win' && (
            <g fill="none" stroke="#C5A265">
              <circle cx="160" cy="118" r="30" strokeWidth="3" />
              <circle cx="160" cy="118" r="46" strokeWidth="1.5" opacity=".7" />
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} d="M160 58V34" transform={`rotate(${i * 30} 160 118)`} strokeWidth="2" opacity=".6" />
              ))}
            </g>
          )}
        </svg>
        <img src={discipleAvatar(before.portrait, before.gender)} alt="" className={`absolute bottom-6 left-1/2 size-14 -translate-x-1/2 rounded-full border-2 ${phase === 'lose' || phase === 'dead' ? 'border-cinnabar grayscale' : 'border-gold'}`} />
      </div>
      <p className="mb-2 text-center text-xs text-gold">
        {t(REALM_KEYS[before.realm])} → {t(REALM_KEYS[before.realm + 1])} · {t('trib.bolts', { n: bolts })}
      </p>
      {done ? (
        <>
          <p className="mb-2 text-sm leading-relaxed" data-testid="trib-result">{t(`trib.result.${phase}`, { name })}</p>
          {phase === 'win' && now && (
            <p className="mb-3 text-center text-sm font-bold tabular-nums text-gold">
              {t(REALM_KEYS[now.realm])} · {t('trib.lifespanUp', { a: before.lifespan, b: now.lifespan })}
            </p>
          )}
          <InkButton className="w-full" onClick={() => onClose(true)} data-testid="trib-close">{t('common.continue')}</InkButton>
        </>
      ) : (
        <>
          <p className="text-center text-2xl font-bold tabular-nums text-gold">{t('trib.chance', { n: Math.round(tribulationChance(g, before, pill) * 100) })}</p>
          <p className="mb-2 text-center text-xs tabular-nums text-paper/80">
            {before.realm === 0 ? t('trib.noDeath') : t('trib.deathRisk', { n: Math.round(deathRisk(before, pill, talisman) * 100) })}
          </p>
          <div className="mb-3 grid gap-1.5">
            {option('use-pill', t('trib.pill', { n: Math.round(pillChance(g) * 100), left: pills }), pills, pill, setUsePill)}
            {option('use-talisman', t('trib.talisman', { left: talismans }), talismans, talisman, setUseTalisman)}
          </div>
          {weak && <p className="mb-2 text-center text-xs text-gold">{t('trib.wounded', { n: MIN_HP_FOR_TRIAL })}</p>}
          <InkButton variant="primary" className="w-full" disabled={phase === 'storm' || weak} onClick={() => setPhase('storm')} data-testid="trib-go">
            {phase === 'storm' ? t('trib.stormV2', { n: Math.min(bolts, strike + 1), total: bolts }) : t('trib.go')}
          </InkButton>
        </>
      )}
    </Modal>
  )
}
