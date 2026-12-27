import { Download, RotateCcw, ScrollText, Trash2, Upload } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { detectLocale } from '../../i18n/geo'
import { LOCALES } from '../../i18n'
import { useStore } from '../../store'
import { exportSave, parseImport } from '../../systems/save'
import type { GameState } from '../../types/game'
import InkButton from './InkButton'
import Modal from './Modal'

interface Props {
  onClose: () => void
  onReplayTutorial: () => void
  onReplayStory: () => void
  onWipe: () => void
  onImported: (g: GameState) => void
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-4 last:mb-0">
    <h3 className="mb-1.5 border-b border-gold/40 pb-1 text-sm font-bold text-cinnabar">{title}</h3>
    <div className="grid grid-cols-1 gap-2">{children}</div>
  </section>
)

function Toggle({ label, value, onChange, id }: { label: string; value: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} data-testid={`toggle-${id}`} onClick={() => onChange(!value)} className="flex min-h-10 items-center justify-between gap-3 text-left text-sm">
      <span>{label}</span>
      <span className={`flex h-6 w-11 shrink-0 rounded-full border border-gold-2 p-0.5 transition ${value ? 'justify-end bg-jade' : 'justify-start bg-paper-2'}`}>
        <span className="size-4.5 rounded-full bg-paper shadow" />
      </span>
    </button>
  )
}

export default function SettingsModal({ onClose, onReplayTutorial, onReplayStory, onWipe, onImported }: Props) {
  const { t, settings, setSettings, game, toast, confirm } = useStore()
  const file = useRef<HTMLInputElement>(null)

  const setAuto = async (auto: boolean) => {
    setSettings({ autoDetectLanguage: auto })
    if (auto) setSettings({ locale: await detectLocale({ ...settings, autoDetectLanguage: true }) })
  }

  const download = () => {
    if (!game) return
    const url = URL.createObjectURL(new Blob([exportSave(game)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'thuong-lam-tong-save.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const upload = async (f: File | undefined) => {
    if (!f) return
    const next = f.size < 1_000_000 ? parseImport(await f.text()) : null
    if (!next) return toast(t('settings.importBad'))
    if (await confirm({ title: t('settings.import'), body: t('settings.importConfirm'), danger: true })) onImported(next)
  }

  const wipe = async () => {
    if (!(await confirm({ title: t('settings.wipe'), body: t('settings.wipe1'), danger: true }))) return
    if (await confirm({ title: t('settings.wipe'), body: t('settings.wipe2'), danger: true })) onWipe()
  }

  const slider = (key: 'bgm' | 'sfx') => (
    <label className="flex min-h-10 items-center gap-3 text-sm">
      <span className="w-28 shrink-0">{t(`settings.${key}`)}</span>
      <input type="range" min={0} max={1} step={0.05} value={settings[key]} onChange={(e) => setSettings({ [key]: Number(e.target.value) })} className="w-0 min-w-0 flex-1 accent-jade" />
      <span className="w-10 text-right tabular-nums">{Math.round(settings[key] * 100)}%</span>
    </label>
  )

  return (
    <Modal title={t('settings.title')} onClose={onClose}>
      <Section title={t('settings.language')}>
        <Toggle id="auto" label={t('settings.auto')} value={settings.autoDetectLanguage} onChange={setAuto} />
        <div className="grid grid-cols-3 gap-1.5">
          {LOCALES.map((l) => (
            <InkButton key={l.id} lang={l.id} data-testid={`set-lang-${l.id}`} variant={settings.locale === l.id ? 'jade' : 'ghost'} className="px-1 text-xs" onClick={() => setSettings({ locale: l.id, autoDetectLanguage: false })}>
              {l.label}
            </InkButton>
          ))}
        </div>
      </Section>
      <Section title={t('settings.audio')}>
        <Toggle id="sound" label={t('settings.sound')} value={settings.sound} onChange={(sound) => setSettings({ sound })} />
        {slider('bgm')}
        {slider('sfx')}
      </Section>
      <Section title={t('settings.gameplay')}>
        <Toggle id="autoPause" label={t('settings.autoPause')} value={settings.autoPause} onChange={(autoPause) => setSettings({ autoPause })} />
        <Toggle id="confirmSpend" label={t('settings.confirmSpend')} value={settings.confirmSpend} onChange={(confirmSpend) => setSettings({ confirmSpend })} />
      </Section>
      <Section title={t('settings.display')}>
        <Toggle id="saver" label={t('settings.saver')} value={settings.batterySaver} onChange={(batterySaver) => setSettings({ batterySaver })} />
        <div className="flex items-center justify-between gap-2 text-sm">
          <span>{t('settings.textSize')}</span>
          <span className="flex gap-1.5">
            {(['medium', 'large'] as const).map((size) => (
              <InkButton key={size} data-testid={`size-${size}`} variant={settings.textSize === size ? 'jade' : 'ghost'} onClick={() => setSettings({ textSize: size })}>
                {t(`settings.size.${size}`)}
              </InkButton>
            ))}
          </span>
        </div>
      </Section>
      <Section title={t('settings.support')}>
        <InkButton variant="ghost" disabled={!game} onClick={onReplayTutorial} data-testid="replay-ftue">
          <RotateCcw className="size-4 shrink-0" /> {t('settings.replayTutorial')}
        </InkButton>
        <InkButton variant="ghost" onClick={onReplayStory} data-testid="replay-story">
          <ScrollText className="size-4 shrink-0" /> {t('story.replay')}
        </InkButton>
      </Section>
      <Section title={t('settings.data')}>
        <div className="grid grid-cols-2 gap-2">
          <InkButton variant="ghost" disabled={!game} onClick={download} data-testid="export">
            <Download className="size-4 shrink-0" /> {t('settings.export')}
          </InkButton>
          <InkButton variant="ghost" onClick={() => file.current?.click()}>
            <Upload className="size-4 shrink-0" /> {t('settings.import')}
          </InkButton>
        </div>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          data-testid="import-input"
          onChange={(e) => {
            void upload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <InkButton variant="primary" disabled={!game} onClick={wipe} data-testid="wipe">
          <Trash2 className="size-4 shrink-0" /> {t('settings.wipe')}
        </InkButton>
      </Section>
    </Modal>
  )
}
