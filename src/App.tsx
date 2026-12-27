import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from './components/common/ConfirmDialog'
import LanguagePicker from './components/common/LanguagePicker'
import { useModalOpen } from './components/common/Modal'
import SettingsModal from './components/common/SettingsModal'
import Toast, { type ToastData } from './components/common/Toast'
import MainLayout from './components/screens/MainLayout'
import OfflineScreen from './components/screens/OfflineScreen'
import PrologueScreen from './components/screens/PrologueScreen'
import SectCreationScreen from './components/screens/SectCreationScreen'
import SplashScreen from './components/screens/SplashScreen'
import TitleScreen from './components/screens/TitleScreen'
import { GEO_TOAST_KEY, OFFLINE_THRESHOLD_MS } from './data/config'
import { FTUE_STEPS } from './data/story'
import { createT } from './i18n'
import { detectLocale } from './i18n/geo'
import { StoreContext, type ConfirmOptions, type Store } from './store'
import { configureAudio, playSfx, suspendAudio, unlockAudio } from './systems/audio'
import { clearGame, clearLegacy, loadGame, loadSettings, saveGame, saveSettings } from './systems/save'
import type { FtueState, GameState, Screen, Settings } from './types/game'

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash')
  const [returnTo, setReturnTo] = useState<Screen | null>(null)
  const [settings, setSettingsState] = useState<Settings>(loadSettings)
  const [game, setGame] = useState<GameState | null>(null)
  const [panel, setPanel] = useState<'settings' | 'language' | null>(null)
  const [toastData, setToast] = useState<ToastData | null>(null)
  const [ask, setAsk] = useState<(ConfirmOptions & { done: (ok: boolean) => void }) | null>(null)
  const gameRef = useRef<GameState | null>(null)
  const modalOpen = useModalOpen()
  const t = useMemo(() => createT(settings.locale), [settings.locale])

  const replaceGame = useCallback((next: GameState | null) => {
    gameRef.current = next
    setGame(next)
    if (next) saveGame(next)
    else clearGame()
  }, [])

  const update = useCallback(<R,>(fn: (g: GameState) => R): R | undefined => {
    if (!gameRef.current) return undefined
    const draft = structuredClone(gameRef.current)
    const result = fn(draft)
    gameRef.current = draft
    setGame(draft)
    saveGame(draft)
    return result
  }, [])

  const setSettings = useCallback((patch: Partial<Settings>) => setSettingsState((s) => ({ ...s, ...patch })), [])
  const toast = useCallback((message: string, action?: ToastData['action']) => setToast({ id: Date.now(), message, action }), [])
  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((done) => setAsk({ ...options, done })),
    [],
  )

  const emit = useCallback(
    (event: string) => {
      const ftue = gameRef.current?.ftue
      if (!ftue || ftue.completed) return
      if (FTUE_STEPS[ftue.step - 1].substeps[ftue.sub]?.advanceOn !== event) return
      update((g) => {
        g.ftue = advance(g.ftue)
      })
    },
    [update],
  )

  const store: Store = { t, settings, setSettings, game, update, replaceGame, toast, confirm, emit }

  useEffect(() => {
    saveSettings(settings)
    configureAudio(settings)
    const root = document.documentElement
    root.lang = settings.locale
    root.classList.toggle('text-large', settings.textSize === 'large')
    root.classList.toggle('saver', settings.batterySaver)
    document.title = t('app.title')
  }, [settings, t])

  useEffect(() => {
    const unlock = () => unlockAudio()
    const visibility = () => suspendAudio(document.hidden)
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('button')) playSfx('wood')
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    window.addEventListener('click', click)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('click', click)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  /** Ba việc khởi tạo thật của Splash; mỗi việc xong báo một nhịp */
  const boot = useCallback(
    async (step: () => void) => {
      const fonts = Promise.race([
        Promise.allSettled([
          document.fonts.load('400 16px "Noto Serif"', 'Thương Lam'),
          document.fonts.load('700 16px "Noto Serif"', 'Thương Lam'),
          document.fonts.load('400 16px "Be Vietnam Pro"', 'Tiếng Việt'),
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]).then(step)
      const save = Promise.resolve().then(() => {
        const loaded = loadGame()
        gameRef.current = loaded
        setGame(loaded)
        step()
      })
      const geo = detectLocale(loadSettings()).then((locale) => {
        setSettings({ locale })
        step()
      })
      await Promise.all([fonts, save, geo])
    },
    [setSettings],
  )

  const enterTitle = useCallback(() => setScreen('title'), [])

  // Toast thuộc về màn đang xem, rời Title thì đóng
  const closeTitleToast = () => setToast(null)

  // Toast một lần duy nhất khi tự nhận ngôn ngữ
  useEffect(() => {
    if (screen !== 'title' || !settings.autoDetectLanguage || localStorage.getItem(GEO_TOAST_KEY)) return
    localStorage.setItem(GEO_TOAST_KEY, '1')
    toast(t('geo.toast'), { label: t('geo.change'), run: () => setPanel('language') })
  }, [screen, settings.autoDetectLanguage, t, toast])

  /** Vào game: hướng dẫn luôn quay về đầu bước hiện tại để mục tiêu chắc chắn tồn tại */
  const enterMain = useCallback(() => {
    update((g) => {
      g.ftue.sub = 0
      g.lastSavedAt = Date.now()
    })
    setScreen('main')
  }, [update])

  const resume = () => {
    const g = gameRef.current
    if (!g) return
    closeTitleToast()
    if (Date.now() - g.lastSavedAt > OFFLINE_THRESHOLD_MS) setScreen('offline')
    else enterMain()
  }

  const startNew = () => {
    closeTitleToast()
    setScreen('prologue')
  }
  const replayStory = () => {
    closeTitleToast()
    setPanel(null)
    setReturnTo(screen)
    setScreen('prologue')
  }
  const replayTutorial = () => {
    update((g) => {
      g.ftue = { step: 1, sub: 0, completed: false }
    })
    setPanel(null)
    if (screen !== 'main') toast(t('settings.ftueQueued'))
  }
  const wipe = () => {
    setPanel(null)
    clearLegacy()
    replaceGame(null)
    setScreen('title')
    toast(t('settings.wiped'))
  }
  const imported = (next: GameState) => {
    replaceGame({ ...next, ftue: { ...next.ftue, sub: 0 } })
    setPanel(null)
    setScreen('title')
    toast(t('settings.imported'))
  }

  return (
    <StoreContext.Provider value={store}>
      <div className="ink-backdrop" aria-hidden>
        <div className="animate-drift" />
        <div className="animate-drift" />
      </div>
      <div className="relative mx-auto h-dvh min-h-[100dvh] w-full max-w-[430px] overflow-hidden shadow-2xl">
        {screen === 'splash' && <SplashScreen boot={boot} onDone={enterTitle} />}
        {screen === 'title' && (
          <TitleScreen
            onResume={resume}
            onNew={startNew}
            onStory={replayStory}
            onSettings={() => setPanel('settings')}
            onLanguage={() => setPanel('language')}
          />
        )}
        {screen === 'prologue' && (
          <PrologueScreen
            replay={returnTo !== null}
            onDone={() => {
              setScreen(returnTo ?? 'creation')
              setReturnTo(null)
            }}
          />
        )}
        {screen === 'creation' && <SectCreationScreen onCreated={() => setScreen('main')} />}
        {screen === 'offline' && <OfflineScreen onClaimed={enterMain} />}
        {screen === 'main' && game && (
          <MainLayout
            onSettings={() => setPanel('settings')}
            onAway={() => setScreen('offline')}
            onRestart={() => {
              replaceGame(null)
              setScreen('creation')
            }}
            paused={panel !== null || modalOpen}
          />
        )}
      </div>
      {panel === 'settings' && (
        <SettingsModal
          onClose={() => setPanel(null)}
          onReplayTutorial={replayTutorial}
          onReplayStory={replayStory}
          onWipe={wipe}
          onImported={imported}
        />
      )}
      {panel === 'language' && <LanguagePicker onClose={() => setPanel(null)} />}
      {ask && (
        <ConfirmDialog
          {...ask}
          onAnswer={(ok) => {
            ask.done(ok)
            setAsk(null)
          }}
        />
      )}
      {toastData && <Toast key={toastData.id} data={toastData} onClose={() => setToast(null)} />}
    </StoreContext.Provider>
  )
}

function advance(f: FtueState): FtueState {
  if (f.sub + 1 < FTUE_STEPS[f.step - 1].substeps.length) return { ...f, sub: f.sub + 1 }
  if (f.step === 6) return { ...f, completed: true }
  return { ...f, step: (f.step + 1) as FtueState['step'], sub: 0 }
}
