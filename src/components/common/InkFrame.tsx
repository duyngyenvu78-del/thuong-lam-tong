import type { HTMLAttributes } from 'react'

const corner = 'pointer-events-none absolute size-3.5 text-gold-2'

/** Thẻ giấy với họa tiết góc hồi văn mảnh */
export default function InkFrame({ children, className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`paper relative rounded-md border border-gold/50 p-3 shadow-sm ${className}`} {...rest}>
      {['top-1 left-1', 'top-1 right-1 rotate-90', 'right-1 bottom-1 rotate-180', 'bottom-1 left-1 -rotate-90'].map((pos) => (
        <svg key={pos} viewBox="0 0 14 14" className={`${corner} ${pos}`} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
          <path d="M1 13V1h12M4 9V4h5v3H7" />
        </svg>
      ))}
      {children}
    </div>
  )
}
