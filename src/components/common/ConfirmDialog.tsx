import { useStore, type ConfirmOptions } from '../../store'
import InkButton from './InkButton'
import Modal from './Modal'

export default function ConfirmDialog({ title, body, danger, onAnswer }: ConfirmOptions & { onAnswer: (ok: boolean) => void }) {
  const { t } = useStore()
  return (
    <Modal title={title} onClose={() => onAnswer(false)} layer="z-[60]">
      <p className="mb-4 text-sm leading-relaxed">{body}</p>
      <div className="grid grid-cols-2 gap-2">
        <InkButton variant="ghost" onClick={() => onAnswer(false)} data-testid="confirm-no">{t('common.cancel')}</InkButton>
        <InkButton variant={danger ? 'primary' : 'jade'} onClick={() => onAnswer(true)} data-testid="confirm-yes">{t('common.confirm')}</InkButton>
      </div>
    </Modal>
  )
}
