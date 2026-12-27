import { Settings as Gear, Volume2, VolumeX } from 'lucide-react'
import { APP_VERSION } from '../../data/config'
import { LOCALES } from '../../i18n'
import { formatNumber, useStore } from '../../store'
import { calendar } from '../../systems/tick'
import InkButton from '../common/InkButton'
import Scenery from './Scenery'

interface Props {
  onResume: () => void
  onNew: () => void
  onStory: () => void
  onSettings: () => void
  onLanguage: () => void
}

const round = 'grid size-10 place-items-center rounded-full border border-gold-2 bg-paper/90 text-sm font-bold text-jade'

export default function TitleScreen({ onResume, onNew, onStory, onSettings, onLanguage }: Props) {
  const { t, settings, setSettings, game, confirm, replaceGame } = useStore()

  const newSect = async () => {
    if (!(await confirm({ title: t('title.newSect'), body: t('title.newConfirm'), danger: true }))) return
    replaceGame(null)
    onNew()
  }

  return (
    <div className="animate-ink relative h-full overflow-hidden">
      <Scenery />
      <div className="relative flex h-full flex-col pt-safe pb-safe">
        <div className="flex justify-end gap-2 p-3">
          <button type="button" className={round} onClick={onLanguage} aria-label={t('settings.language')} data-testid="title-lang">
            {LOCALES.find((l) => l.id === settings.locale)!.code}
          </button>
          <button type="button" className={round} onClick={onSettings} aria-label={t('settings.title')} data-testid="title-settings">
            <Gear className="size-5" />
          </button>
          <button type="button" className={round} onClick={() => setSettings({ sound: !settings.sound })} aria-label={t('settings.sound')} aria-pressed={settings.sound}>
            {settings.sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          </button>
        </div>
        <div className="mt-[6%] px-4 text-center">
          <h1 className="text-[2rem] leading-snug font-bold tracking-wide text-jade uppercase drop-shadow-[0_1px_0_#C5A265]">{t('app.title')}</h1>
          <p className="mt-1 font-serif text-sm tracking-[.3em] text-cinnabar">{t('title.subtitle')}</p>
        </div>
        <div className="mt-auto flex min-h-1/3 flex-col items-center justify-end gap-2.5 px-8 pb-2">
          {game ? (
            <>
              <InkButton variant="primary" className="min-h-16 w-full flex-col gap-0.5 border-2" onClick={onResume} data-testid="resume">
                <span className="font-serif text-lg font-bold uppercase">{t('title.continue')}</span>
                <span className="text-xs tabular-nums opacity-90">
                  {t('title.summary', { year: calendar(game.days).year, grade: t(`grade.${game.grade}`), n: game.disciples.filter((d) => !d.fallen).length, lt: formatNumber(game.stones) })}
                </span>
              </InkButton>
              <InkButton variant="ghost" className="w-full" onClick={newSect} data-testid="new-sect">{t('title.newSect')}</InkButton>
            </>
          ) : (
            <InkButton variant="primary" className="min-h-16 w-full border-2" onClick={onNew} data-testid="start">
              <span className="font-serif text-lg font-bold uppercase">{t('title.start')}</span>
            </InkButton>
          )}
          <div className="flex w-full items-center justify-between text-xs text-paper">
            <span className="tabular-nums opacity-80">{APP_VERSION}</span>
            <button type="button" className="min-h-9 underline" onClick={onStory} data-testid="watch-story">{t('title.story')}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
