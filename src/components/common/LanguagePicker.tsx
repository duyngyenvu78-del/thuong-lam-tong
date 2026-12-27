import { Check } from 'lucide-react'
import { LOCALES } from '../../i18n'
import { useStore } from '../../store'
import InkButton from './InkButton'
import Modal from './Modal'

export default function LanguagePicker({ onClose }: { onClose: () => void }) {
  const { t, settings, setSettings } = useStore()
  return (
    <Modal title={t('settings.language')} onClose={onClose}>
      <div className="grid gap-2">
        {LOCALES.map((l) => (
          <InkButton
            key={l.id}
            lang={l.id}
            data-testid={`lang-${l.id}`}
            variant={settings.locale === l.id ? 'jade' : 'ghost'}
            onClick={() => {
              setSettings({ locale: l.id, autoDetectLanguage: false })
              onClose()
            }}
          >
            {l.label}
            {settings.locale === l.id && <Check className="size-4" />}
          </InkButton>
        ))}
      </div>
    </Modal>
  )
}
