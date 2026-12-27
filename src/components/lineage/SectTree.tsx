import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { LIFESPAN_WARNING } from '../../data/config'
import { REALM_KEYS } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { discipleAvatar } from '../../systems/avatar'
import { traitEffect, traitTone } from '../common/TraitBadges'
import { isReadyForTribulation, masterOf, needOf } from '../../systems/tick'
import type { Disciple } from '../../types/game'

const W = 134
const GAP_X = 8
const GAP_Y = 30
const MIN = 0.5
const MAX = 1.6
const clamp = (s: number) => Math.min(MAX, Math.max(MIN, s))
type Mode = 'fit' | 'full' | 'master'

function layout(list: Disciple[], H: number) {
  const ids = new Set(list.map((d) => d.id))
  const root = list.find((d) => d.isMaster)!
  const parentOf = (d: Disciple) => (d === root ? null : d.parentId && ids.has(d.parentId) ? d.parentId : root.id)
  const pos = new Map<string, { x: number; y: number }>()
  const links: [string, string][] = []
  let cursor = 0
  let depthMax = 0
  const place = (d: Disciple, depth: number) => {
    depthMax = Math.max(depthMax, depth)
    const kids = depth < 8 ? list.filter((x) => parentOf(x) === d.id) : []
    kids.forEach((k) => {
      links.push([d.id, k.id])
      place(k, depth + 1)
    })
    const x = kids.length ? (pos.get(kids[0].id)!.x + pos.get(kids[kids.length - 1].id)!.x) / 2 : cursor++ * (W + GAP_X)
    pos.set(d.id, { x, y: depth * (H + GAP_Y) })
  }
  place(root, 0)
  return { pos, links, width: cursor * (W + GAP_X) - GAP_X, height: depthMax * (H + GAP_Y) + H }
}

export default function SectTree({ list, focusId, onSelect }: { list: Disciple[]; focusId: string | null; onSelect: (d: Disciple) => void }) {
  const { t, game, settings } = useStore()
  // Node đo bằng px nên phải cao thêm khi người chơi chọn cỡ chữ Lớn
  const H = settings.textSize === 'large' ? 206 : 184
  const g = game!
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ x: 0, y: 0, s: 1 })
  const [mode, setMode] = useState<Mode | null>('full')
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const dragged = useRef(false)
  const key = list.map((d) => `${d.id}>${d.parentId}`).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tree = useMemo(() => layout(list, H), [key, H])
  const master = masterOf(g)

  const centerOn = (id: string, s: number) => {
    const el = box.current
    const p = tree.pos.get(id)
    if (!el || !p) return
    setView({ s, x: el.clientWidth / 2 - (p.x + W / 2) * s, y: Math.min(12, el.clientHeight / 2 - (p.y + H / 2) * s) })
  }
  const show = (next: Mode) => {
    const el = box.current!
    setMode(next)
    if (next === 'fit') {
      const s = clamp(Math.min((el.clientWidth - 16) / tree.width, (el.clientHeight - 80) / tree.height))
      setView({ s, x: (el.clientWidth - tree.width * s) / 2, y: 12 })
    } else centerOn(master.id, next === 'master' ? 1.4 : 1)
  }

  // Vào tab hoặc cây đổi hình dạng: trở về chế độ đang chọn
  useLayoutEffect(() => show(mode ?? 'full'), [tree])
  useEffect(() => {
    if (focusId) {
      setMode(null)
      centerOn(focusId, 1)
    }
  }, [focusId, tree])

  const zoomAt = (factor: number, cx: number, cy: number) =>
    setView((v) => {
      const s = clamp(v.s * factor)
      return { s, x: cx - ((cx - v.x) / v.s) * s, y: cy - ((cy - v.y) / v.s) * s }
    })

  useEffect(() => {
    const el = box.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      setMode(null)
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const down = (e: ReactPointerEvent) => {
    if (!pointers.current.size) dragged.current = false
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const move = (e: ReactPointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const next = { x: e.clientX, y: e.clientY }
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
    // Dưới ngưỡng thì vẫn là một cú chạm
    if (!dragged.current && !other && Math.hypot(next.x - prev.x, next.y - prev.y) < 6) return
    if (!dragged.current) box.current!.setPointerCapture(e.pointerId)
    dragged.current = true
    pointers.current.set(e.pointerId, next)
    setMode(null)
    if (other) {
      const r = box.current!.getBoundingClientRect()
      const ratio = Math.hypot(next.x - other.x, next.y - other.y) / Math.max(1, Math.hypot(prev.x - other.x, prev.y - other.y))
      zoomAt(ratio, (next.x + other.x) / 2 - r.left, (next.y + other.y) / 2 - r.top)
    } else setView((v) => ({ ...v, x: v.x + next.x - prev.x, y: v.y + next.y - prev.y }))
  }
  const up = (e: ReactPointerEvent) => void pointers.current.delete(e.pointerId)

  return (
    <div className="relative h-full">
      <div
        ref={box}
        className="h-full cursor-grab touch-none overflow-clip select-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => dragged.current && e.stopPropagation()}
        data-testid="tree"
        data-scale={view.s.toFixed(2)}
      >
        <div className="relative origin-top-left" style={{ width: tree.width, height: tree.height, transform: `translate(${view.x}px,${view.y}px) scale(${view.s})` }}>
          <svg width={tree.width} height={tree.height} className="absolute inset-0 text-gold-2" aria-hidden>
            {tree.links.map(([a, b]) => {
              const p = tree.pos.get(a)!
              const c = tree.pos.get(b)!
              return <path key={b} d={`M${p.x + W / 2} ${p.y + H}v${GAP_Y / 2}H${c.x + W / 2}V${c.y}`} fill="none" stroke="currentColor" strokeWidth="1.5" />
            })}
          </svg>
          {list.map((d) => {
            const p = tree.pos.get(d.id)
            if (!p) return null
            const low = d.lifespan - d.age < LIFESPAN_WARNING
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelect(d)}
                draggable={false}
                data-testid={`card-${d.isMaster ? 'master' : d.id}`}
                data-ftue-target={`card-${d.isMaster ? 'master' : d.id}`}
                className={`paper absolute flex flex-col items-center overflow-hidden rounded-md border px-1 py-1 text-center shadow-sm ${d.isMaster ? 'border-2 border-cinnabar' : 'border-gold-2'} ${d.fallen ? 'opacity-50 grayscale' : ''}`}
                style={{ left: p.x, top: p.y, width: W, height: H }}
              >
                {isReadyForTribulation(g, d) && <span className="absolute top-1 right-1 size-3 rounded-full bg-gold ring-2 ring-cinnabar" data-testid="ready-dot" title={t('lineage.ready')} />}
                <img src={discipleAvatar(d.portrait, d.gender)} alt="" draggable={false} className="size-11 shrink-0 rounded-full border border-gold-2" />
                <span className="text-[0.625rem] leading-tight text-cinnabar">{t(`rank.${d.rank}`)}</span>
                <span className="max-w-full font-serif text-xs leading-tight font-bold">{discipleName(t, d)}</span>
                <span className="text-[0.625rem] leading-tight text-jade">{t('realm.layer', { realm: t(REALM_KEYS[d.realm]), n: d.layer })}</span>
                <span className="flex max-w-full flex-wrap justify-center gap-0.5">
                  {[...d.traits, ...(d.inherited ? [d.inherited.trait] : [])].map((id) => (
                    <span key={id} title={traitEffect(t, id)} className={`rounded border px-0.5 text-[0.5625rem] leading-tight ${traitTone(id)}`}>{t(`trait.${id}.name`)}</span>
                  ))}
                </span>
                <span className="my-0.5 h-1 w-full shrink-0 overflow-hidden rounded-full bg-paper-2">
                  <span className="block h-full bg-jade-2" style={{ width: `${Math.min(100, (d.cultivation / needOf(g, d.realm, d.layer)) * 100)}%` }} />
                </span>
                <span className={`text-[0.625rem] leading-tight tabular-nums ${low ? 'font-bold text-cinnabar' : 'text-smoke'}`}>{t('stat.years', { a: Math.floor(d.age), b: d.lifespan })}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3" data-testid="zoombar">
        <div className="pointer-events-auto flex gap-1 rounded-lg border border-gold-2 bg-paper p-1 shadow-lg">
          {(['fit', 'full', 'master'] as const).map((z) => (
            <button key={z} type="button" aria-pressed={mode === z} onClick={() => show(z)} data-testid={`zoom-${z}`} className={`min-h-9 rounded-md px-3 text-xs font-medium ${mode === z ? 'bg-jade text-paper' : 'text-ink'}`}>
              {t(`zoom.${z}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
