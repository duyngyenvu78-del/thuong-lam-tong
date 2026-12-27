import { useEffect, useLayoutEffect, useState } from 'react'
import { FTUE_STEPS } from '../../data/story'
import { useStore } from '../../store'
import { macLaoAvatar } from '../../systems/avatar'
import { claimGift } from '../../systems/engine'
import { masterOf } from '../../systems/tick'
import type { GameState } from '../../types/game'
import InkButton from './InkButton'

interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** Mục tiêu đã làm xong từ trước (xem lại hướng dẫn) thì cho bấm "Tiếp" */
function alreadyDone(g: GameState, event: string) {
  const master = masterOf(g)
  if (event === 'array:upgraded') return g.arrayLevel > 0
  if (event === 'train:tran') return g.disciples.some((d) => d.id === 'tran' && d.training)
  if (event === 'equip:done') return !g.inventory.greenwoodSword
  if (event === 'tribulation:done') return master.realm > 0
  return false
}

export default function SpotlightOverlay() {
  const { t, game, update, emit, confirm } = useStore()
  const [box, setBox] = useState<Box | null>(null)
  const [missing, setMissing] = useState(false)
  const ftue = game!.ftue
  const step = FTUE_STEPS[ftue.step - 1]
  const sub = step.substeps[ftue.sub]

  useLayoutEffect(() => {
    setBox(null)
    setMissing(false)
    if (!sub.target) return
    let scrolled = false
    let misses = 0
    const measure = () => {
      const el = document.querySelector(`[data-ftue-target="${sub.target}"]`)
      if (!el) {
        if (++misses > 5) {
          setBox(null)
          setMissing(true)
        }
        return
      }
      if (!scrolled) {
        el.scrollIntoView({ block: 'center' })
        scrolled = true
      }
      misses = 0
      const r = el.getBoundingClientRect()
      const next = { top: r.top - 4, left: r.left - 4, width: r.width + 8, height: r.height + 8 }
      setMissing(false)
      setBox((prev) => (prev && Object.entries(next).every(([k, v]) => Math.abs(prev[k as keyof Box] - v) < 0.5) ? prev : next))
    }
    measure()
    const timer = setInterval(measure, 120)
    return () => clearInterval(timer)
  }, [sub])

  // Phím Tab không được lọt ra ngoài vùng sáng
  useEffect(() => {
    const trap = (e: KeyboardEvent) => e.key === 'Tab' && e.preventDefault()
    window.addEventListener('keydown', trap)
    return () => window.removeEventListener('keydown', trap)
  }, [])

  const skip = async () => {
    if (!(await confirm({ title: t('ftue.skip'), body: t('ftue.skipConfirm') }))) return
    update((g) => {
      g.ftue.completed = true
    })
  }

  const done = alreadyDone(game!, sub.advanceOn)
  const showNext = sub.advanceOn === 'next' || done || missing
  const next = () => {
    // Rời lời thoại đầu bước 6: trao quà khai tông (chỉ một lần)
    if (ftue.step === 6 && ftue.sub === 0) update(claimGift)
    emit(sub.advanceOn)
  }

  const vh = window.innerHeight
  const onTop = box ? box.top + box.height / 2 > vh / 2 : false
  const dim = 'fixed bg-ink/55'
  const bottom = box ? box.top + box.height : 0

  return (
    <div className="fixed inset-0 z-[55] pointer-events-none" data-testid="ftue">
      {box ? (
        <>
          <div className={`${dim} pointer-events-auto`} style={{ top: 0, left: 0, right: 0, height: Math.max(0, box.top) }} />
          <div className={`${dim} pointer-events-auto`} style={{ top: bottom, left: 0, right: 0, bottom: 0 }} />
          <div className={`${dim} pointer-events-auto`} style={{ top: box.top, left: 0, width: Math.max(0, box.left), height: box.height }} />
          <div className={`${dim} pointer-events-auto`} style={{ top: box.top, left: box.left + box.width, right: 0, height: box.height }} />
          <div className={`fixed rounded-lg border-2 border-gold shadow-[0_0_14px_#C5A265] ${showNext ? 'pointer-events-auto' : ''}`} style={box} />
        </>
      ) : (
        <div className="pointer-events-auto absolute inset-0 bg-ink/55" />
      )}
      <div
        className="pointer-events-auto fixed left-1/2 w-[min(406px,calc(100vw-1.5rem))] -translate-x-1/2"
        style={
          !box
            ? { top: '35%' }
            : onTop
              ? { bottom: Math.max(8, vh - box.top + 10) }
              : { top: Math.min(bottom + 10, vh - 200) }
        }
      >
        <div className="paper animate-rise rounded-xl border-2 border-gold-2 p-3 shadow-2xl">
          <div className="flex gap-3">
            <img src={macLaoAvatar()} alt="" className="size-14 shrink-0 rounded-full border border-gold-2" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-jade">
                {t('ftue.speaker')} · <span className="tabular-nums">{ftue.step}/6</span> · {t(step.titleKey)}
              </p>
              <p className="mt-1 text-sm leading-snug">{t(sub.textKey)}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button type="button" onClick={skip} className="min-h-9 text-xs text-smoke underline" data-testid="ftue-skip">
              {t('ftue.skip')}
            </button>
            {showNext && (
              <InkButton onClick={next} data-testid="ftue-next">
                {t(ftue.step === 6 && ftue.sub === 1 ? 'ftue.finish' : ftue.step === 6 ? 'ftue.claim' : 'ftue.next')}
              </InkButton>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
