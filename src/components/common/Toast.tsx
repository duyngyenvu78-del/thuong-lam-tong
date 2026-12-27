import { useEffect, useRef } from 'react'

export interface ToastData {
  id: number
  message: string
  action?: { label: string; run: () => void }
}

export default function Toast({ data, onClose }: { data: ToastData; onClose: () => void }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const timer = setTimeout(() => close.current(), data.action ? 7000 : 2800)
    return () => clearTimeout(timer)
  }, [data])
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+22%)] z-[70] flex justify-center px-4">
      <div role="status" className="animate-rise pointer-events-auto flex max-w-[390px] items-center gap-3 rounded-lg border border-gold bg-ink/95 px-3 py-2 text-xs text-paper shadow-lg">
        <span>{data.message}</span>
        {data.action && (
          <button
            type="button"
            className="min-h-8 shrink-0 rounded border border-gold px-2 font-medium text-gold"
            onClick={() => {
              data.action!.run()
              onClose()
            }}
          >
            {data.action.label}
          </button>
        )}
      </div>
    </div>
  )
}
