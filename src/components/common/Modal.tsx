import { X } from 'lucide-react'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useStore } from '../../store'

let count = 0
const listeners = new Set<() => void>()
const bump = (n: number) => {
  count += n
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
/** Có hộp thoại nào đang mở không (để tạm dừng game và ẩn spotlight) */
export const useModalOpen = () => useSyncExternalStore(subscribe, () => count > 0)

interface Props {
  title: string
  children: ReactNode
  onClose?: () => void
  sheet?: boolean
  /** Lớp xếp chồng: hộp xác nhận nằm trên cả cài đặt */
  layer?: string
}

export default function Modal({ title, children, onClose, sheet, layer = 'z-50' }: Props) {
  const { t } = useStore()
  useEffect(() => {
    bump(1)
    return () => bump(-1)
  }, [])
  return (
    <div className={`fixed inset-0 ${layer} flex justify-center bg-ink/65 px-3 ${sheet ? 'items-end' : 'items-center'}`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`paper animate-rise flex max-h-[88dvh] w-full max-w-[406px] flex-col border-2 border-gold-2 shadow-2xl ${sheet ? 'rounded-t-xl pb-safe' : 'rounded-xl'}`}
      >
        <header className="flex items-center justify-between gap-2 border-b border-gold/50 py-2 pr-2 pl-4">
          <h2 className="text-base font-bold text-jade">{title}</h2>
          {onClose ? (
            <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid size-9 shrink-0 place-items-center">
              <X className="size-5" />
            </button>
          ) : (
            <span className="size-9" />
          )}
        </header>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  )
}
