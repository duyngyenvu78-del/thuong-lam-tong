import { Backpack, Gem, Landmark, Mountain, Pause, ScrollText, Settings as Gear, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DEADLINE_YEAR, OFFLINE_THRESHOLD_MS } from '../../data/config'
import { discipleName, formatNumber, useStore } from '../../store'
import { calendar, economy, isBlocked, isFading, isReadyForTribulation, living, tick } from '../../systems/tick'
import type { Speed, TabId } from '../../types/game'
import DebugPanel from '../common/DebugPanel'
import EventModals from '../common/EventModals'
import Modal, { useBlockingModal } from '../common/Modal'
import SpotlightOverlay from '../common/SpotlightOverlay'
import InventoryTab from '../tabs/InventoryTab'
import LineageTab from '../tabs/LineageTab'
import RealmTab from '../tabs/RealmTab'
import SectTab from '../tabs/SectTab'

const TABS = [
  { id: 'sect', icon: Landmark },
  { id: 'lineage', icon: Users },
  { id: 'realm', icon: Mountain },
  { id: 'inventory', icon: Backpack },
] as const

interface Props {
  onSettings: () => void
  onAway: () => void
  onRestart: () => void
  paused: boolean
}

export default function MainLayout({ onSettings, onAway, onRestart, paused }: Props) {
  const { t, game, update, emit, settings, toast } = useStore()
  const g = game!
  const [tab, setTab] = useState<TabId>('sect')
  const [focus, setFocus] = useState<string>()
  const [journal, setJournal] = useState(false)
  const [money, setMoney] = useState(false)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const alerted = useRef(new Set<string>())
  const { income, expense, net } = economy(g)
  const date = calendar(g.days)
  const sectName = g.sectName || t('default.sectName')
  const teaching = !g.ftue.completed
  const showMoney = money || (teaching && g.ftue.step === 1 && g.ftue.sub === 0)

  useEffect(() => {
    const beat = () => {
      if (document.hidden) return
      let away = false
      update((state) => {
        const now = Date.now()
        const gap = now - state.lastSavedAt
        if (gap > OFFLINE_THRESHOLD_MS) {
          away = true
          return
        }
        if (!pausedRef.current && state.speed && !isBlocked(state)) tick(state, Math.min(2, Math.max(0, gap / 1000)) * state.speed)
        state.lastSavedAt = now
      })
      if (away) onAway()
    }
    const timer = setInterval(beat, 500)
    document.addEventListener('visibilitychange', beat)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', beat)
    }
  }, [update, onAway])

  // Tự tạm dừng: áp dụng cho cả Chưởng môn lẫn đệ tử
  useEffect(() => {
    if (!settings.autoPause || teaching) return
    let message = ''
    for (const d of living(g)) {
      const reasons = [isReadyForTribulation(g, d) && 'alert.tribulation', isFading(d) && 'alert.lifespan']
      for (const reason of reasons) {
        const key = `${reason}:${d.id}:${d.realm}`
        if (!reason || alerted.current.has(key)) continue
        alerted.current.add(key)
        message = t(reason, { name: discipleName(t, d) })
      }
    }
    if (!message) return
    update((state) => {
      state.speed = 0
    })
    toast(message)
  }, [g, settings.autoPause, teaching, t, toast, update])

  const cycleSpeed = () =>
    update((state) => {
      state.speed = ((state.speed + 1) % 3) as Speed
    })

  const go = (next: TabId, discipleId?: string) => {
    setTab(next)
    setFocus(discipleId)
    setMoney(false)
    emit(`tab:${next}`)
  }

  const square = 'grid h-10 min-w-10 shrink-0 place-items-center rounded-md border border-gold/60'
  const nameSize = [...sectName].length > 13 ? 'text-xs' : 'text-sm'

  return (
    <div className="paper relative flex h-full flex-col" data-testid="main">
      <header className="relative z-10 border-b-2 border-gold-2 bg-jade px-2 pt-safe text-paper">
        <div className="flex items-center gap-1.5 py-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <h1 className={`${nameSize} leading-tight font-bold break-words`} data-testid="sect-name">{sectName}</h1>
            <span className="shrink-0 rounded border border-gold bg-cinnabar px-1 text-[0.625rem] leading-4" title={t(`grade.${g.grade}`)}>{t(`grade.short.${g.grade}`)}</span>
          </div>
          <button type="button" className={`${square} !flex items-center gap-1 px-1.5`} onClick={() => setMoney((v) => !v)} aria-expanded={showMoney} data-testid="money">
            <Gem className="size-4 shrink-0 text-gold" />
            <span className="text-left text-xs leading-tight tabular-nums">
              <b className="block">{formatNumber(g.stones)}</b>
              <span className="block text-[0.625rem] text-gold">{net >= -0.05 ? '+' : ''}{(Math.round(net * 10) / 10 + 0).toFixed(1)}/s</span>
            </span>
          </button>
          <button type="button" className={`${square} text-xs font-bold tabular-nums`} onClick={cycleSpeed} aria-label={t('hud.speed')} data-testid="speed">
            {g.speed === 0 ? <Pause className="size-4" /> : `${g.speed}x`}
          </button>
          <button type="button" className={square} onClick={onSettings} aria-label={t('settings.title')} data-testid="main-settings">
            <Gear className="size-5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-gold/30 py-1 text-xs tabular-nums">
          <span className="whitespace-nowrap" data-testid="date">{t('hud.date', { y: date.year, m: date.month, d: date.day })}</span>
          <span className="text-center text-gold" data-testid="deadline">
            {g.endless ? t('hud.endless') : t('hud.deadline', { n: Math.max(0, DEADLINE_YEAR - date.year) })}
          </span>
          <button type="button" className="grid size-8 shrink-0 place-items-center rounded border border-gold/50" onClick={() => setJournal(true)} aria-label={t('hud.journal')} data-testid="journal">
            <ScrollText className="size-4" />
          </button>
        </div>
        {showMoney && (
          <div className="paper absolute top-full right-2 z-20 mt-1 grid w-60 grid-cols-3 gap-1 rounded-lg border-2 border-gold-2 p-2 text-center text-ink shadow-lg" data-ftue-target="economy">
            {([['income', income, 'text-jade-2'], ['expense', expense, 'text-cinnabar'], ['net', net, 'text-ink']] as const).map(([key, value, color]) => (
              <div key={key}>
                <p className="text-xs text-smoke">{t(`hud.${key}`)}</p>
                <p className={`text-sm font-bold tabular-nums ${color}`}>{value.toFixed(1)}</p>
                <p className="text-[0.625rem] text-smoke">{t('hud.perSecond')}</p>
              </div>
            ))}
          </div>
        )}
      </header>
      <main className="min-h-0 flex-1">
        {tab === 'sect' && <SectTab go={go} />}
        {tab === 'lineage' && <LineageTab go={go} />}
        {tab === 'realm' && <RealmTab />}
        {tab === 'inventory' && <InventoryTab focusId={focus} />}
      </main>
      <nav className="grid grid-cols-4 border-t-2 border-gold-2 bg-jade pb-safe text-paper">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => go(id)}
            aria-current={tab === id ? 'page' : undefined}
            data-ftue-target={`nav-${id}`}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${tab === id ? 'bg-splash font-bold text-gold' : ''}`}
          >
            <Icon className="size-5" />
            {t(`tab.${id}`)}
          </button>
        ))}
      </nav>
      {journal && (
        <Modal title={t('hud.journal')} sheet onClose={() => setJournal(false)}>
          {g.ancestors.length > 0 && (
            <section className="mb-3 rounded-md border border-gold/60 bg-paper-2 p-2" data-testid="memorial">
              <h3 className="mb-1 text-sm font-bold text-cinnabar">{t('memorial.title')}</h3>
              <ul className="grid gap-0.5 text-xs">
                {g.ancestors.map((d) => (
                  <li key={d.id}>{t(`memorial.${d.cause}`, { name: discipleName(t, d), y: d.year })}</li>
                ))}
              </ul>
            </section>
          )}
          <ul className="grid gap-2 text-sm">
            {g.log.map((e, i) => (
              <li key={i} className="border-b border-gold/30 pb-1">
                <b className="mr-2 text-jade tabular-nums">{t('hud.year', { y: e.year })}</b>
                {t(e.key, { who: e.who ? discipleName(t, e.who) : '', item: e.item ? t(`item.${e.item}.name`) : '', n: e.n ?? 0 })}
              </li>
            ))}
          </ul>
        </Modal>
      )}
      <EventModals onRestart={onRestart} />
      {import.meta.env.DEV && <DebugPanel onAway={onAway} />}
      {teaching && <SpotlightGate />}
    </div>
  )
}

/** Ẩn spotlight khi có hộp thoại chặn đang mở */
function SpotlightGate() {
  const blocked = useBlockingModal()
  return blocked ? null : <SpotlightOverlay />
}
