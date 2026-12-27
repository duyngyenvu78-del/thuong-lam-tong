import type { RelicId } from '../../types/game'

const PATHS: Record<RelicId, string> = {
  sword: 'M12 2l2.5 3v11h-5V5zM6 16h12M12 16v5M10 22h4',
  cauldron: 'M5 9h14c0 6-3 10-7 10S5 15 5 9zM4 9h16M8 19l-2 3m10-3l2 3M9 6q2-2 0-4m5 4q2-2 0-4',
  compass: 'M12 2l9 5v10l-9 5-9-5V7zM12 7a5 5 0 100 10 5 5 0 000-10zM12 9l2 3-2 3-2-3z',
}

export function RelicIcon({ id }: { id: RelicId }) {
  return (
    <svg viewBox="0 0 24 24" className="size-9 shrink-0 text-jade" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[id]} />
    </svg>
  )
}
