import type { ButtonHTMLAttributes } from 'react'

const styles = {
  primary: 'bg-cinnabar text-paper border-gold shadow-md',
  jade: 'bg-jade text-paper border-gold/70',
  ghost: 'bg-paper/80 text-ink border-gold-2/60',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof styles }

export default function InkButton({ variant = 'jade', className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-center text-sm font-medium transition active:scale-[.97] disabled:opacity-45 ${styles[variant]} ${className}`}
      {...rest}
    />
  )
}
