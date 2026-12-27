import { useEffect, useState } from 'react'
import { PROLOGUE_SCENES } from '../../data/story'
import { useStore } from '../../store'
import { playSfx } from '../../systems/audio'

const ART = [
  // Đêm tàn trận
  <>
    <circle cx="245" cy="45" r="22" fill="#9E3B33" />
    <path d="M0 160L70 80l40 40 50-70 55 80 40-35 65 65z" fill="#1F4A42" />
    <path d="M118 128l14-40 8 20 10-34 9 30 12-18 6 42z" fill="#9E3B33" opacity=".85" />
    <path d="M60 20l30 40-14 4 22 34M205 8l-20 36 14 6-24 34" stroke="#C5A265" strokeWidth="2" fill="none" />
  </>,
  // Di mệnh dưới mưa
  <>
    <path d="M0 160q80-50 160-30t160-20v50z" fill="#1F4A42" />
    <g stroke="#B9C4B8" strokeWidth="1" opacity=".55">
      {Array.from({ length: 34 }, (_, i) => (
        <path key={i} d={`M${(i * 47) % 330} ${(i * 29) % 110}l-7 20`} />
      ))}
    </g>
    <rect x="140" y="70" width="40" height="40" rx="5" fill="#2D665B" stroke="#C5A265" strokeWidth="2" />
    <circle cx="160" cy="90" r="34" fill="none" stroke="#C5A265" opacity=".6" />
    <path d="M160 70V56m-9 25h18v18h-18z" stroke="#C5A265" strokeWidth="2" fill="none" />
  </>,
  // Ngày đầu khởi phục
  <>
    <circle cx="160" cy="80" r="34" fill="#C5A265" opacity=".7" />
    <path d="M0 160L80 70l45 45 40-40 75 70 35-30 45 45z" fill="#2D665B" />
    <ellipse cx="90" cy="120" rx="110" ry="9" fill="#F5EFE4" opacity=".5" />
    <ellipse cx="250" cy="138" rx="100" ry="8" fill="#F5EFE4" opacity=".45" />
    <g fill="#162E29">
      <circle cx="140" cy="128" r="6" /><path d="M132 160l8-26 8 26z" />
      <circle cx="164" cy="124" r="7" /><path d="M154 160l10-30 10 30z" />
      <circle cx="188" cy="129" r="6" /><path d="M180 160l8-25 8 25z" />
    </g>
  </>,
]

export default function PrologueScreen({ replay, onDone }: { replay: boolean; onDone: () => void }) {
  const { t } = useStore()
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(1)
  const scene = PROLOGUE_SCENES[index]
  const complete = shown >= scene.lines.length

  useEffect(() => playSfx('paper'), [index])
  useEffect(() => {
    if (complete) return
    const timer = setTimeout(() => setShown((n) => n + 1), 1400)
    return () => clearTimeout(timer)
  }, [shown, complete])

  const advance = () => {
    if (!complete) return setShown(scene.lines.length)
    if (index === PROLOGUE_SCENES.length - 1) return onDone()
    setIndex(index + 1)
    setShown(1)
  }

  return (
    <div className="relative flex h-full flex-col bg-ink pt-safe pb-safe text-paper" onClick={advance} data-testid="prologue">
      <div className="flex items-center justify-between p-3">
        <span className="text-sm tabular-nums text-gold">{index + 1}/3</span>
        <button
          type="button"
          className="min-h-10 rounded-md border border-gold/70 px-3 text-sm"
          data-testid="skip"
          onClick={(e) => {
            e.stopPropagation()
            onDone()
          }}
        >
          {t('story.skip')}
        </button>
      </div>
      <div key={index} className="animate-ink flex min-h-0 flex-1 flex-col overflow-y-auto px-6">
        <svg viewBox="0 0 320 160" className="w-full shrink-0 rounded-lg border border-gold/50 bg-splash" aria-hidden>{ART[index]}</svg>
        {replay && <p className="mt-3 text-center text-xs text-smoke">{t('story.replay')}</p>}
        <h2 className="mt-5 mb-4 text-center text-xl font-bold text-gold">{t(scene.titleKey)}</h2>
        {scene.lines.slice(0, shown).map((key) => (
          <p key={key} className="animate-rise mb-3 font-serif text-base leading-relaxed">{t(key)}</p>
        ))}
      </div>
      <button type="button" className="min-h-14 shrink-0 text-xs text-gold/80" data-testid="story-next">
        {t(complete ? 'story.tapNext' : 'story.tapShow')}
      </button>
    </div>
  )
}
