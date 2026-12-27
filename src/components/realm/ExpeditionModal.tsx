import { Gift, Skull, Sparkles, Swords, TriangleAlert, Waves } from 'lucide-react'
import { useEffect, useState } from 'react'
import { discipleName, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { discipleAvatar } from '../../systems/avatar'
import { applyNode, endExpedition, resolveNode, zoneOf, type NodeOutcome } from '../../systems/expedition'
import { living } from '../../systems/tick'
import type { NodeType } from '../../types/game'
import InkButton from '../common/InkButton'
import Modal from '../common/Modal'

const ICONS: Record<NodeType, typeof Swords> = { beast: Swords, fortune: Gift, trap: TriangleAlert, spring: Waves, boss: Skull }
const TURN_MS = 650

interface Summary {
  result: 'win' | 'lose' | 'retreat'
  stones: number
  items: string[]
}

const Bar = ({ value, max, color }: { value: number; max: number; color: string }) => (
  <div className="h-3 overflow-hidden rounded-full bg-paper-2 ring-1 ring-gold/70">
    <div className={`h-full transition-[width] duration-200 ${color}`} style={{ width: `${Math.max(0, (value / max) * 100)}%` }} />
  </div>
)

export default function ExpeditionModal({ onClose }: { onClose: () => void }) {
  const { t, game, update } = useStore()
  const g = game!
  const x = g.expedition
  const [fight, setFight] = useState<NodeOutcome | null>(null)
  const [turn, setTurn] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [note, setNote] = useState('')
  const [summary, setSummary] = useState<Summary | null>(null)
  const [zoneId] = useState(x?.zone ?? 'purpleMist')

  const finish = (result: Summary['result']) => {
    const run = update((state) => {
      const e = state.expedition!
      const data = { result, stones: e.stones, items: [...e.items] }
      endExpedition(state, result)
      return data
    })
    setFight(null)
    if (run) setSummary(run)
  }

  const settle = (out: NodeOutcome) => {
    const ended = update((state) => applyNode(state, out))
    const loot = [out.stones ? `+${out.stones} ${t('common.stones')}` : '', ...out.items.map((id) => `+1 ${t(`item.${id}.name`)}`)].filter(Boolean).join(' · ')
    setNote(`${t(`node.${out.type}.done`)} ${loot}`)
    setFight(null)
    if (ended) finish(out.win ? 'win' : 'lose')
  }

  const enter = (choice: number) => {
    const out = update((state) => resolveNode(state, choice))!
    if (out.turns.length) {
      setTurn(0)
      setFight(out)
    } else {
      playSfx(out.type === 'trap' ? 'thunder' : 'paper')
      settle(out)
    }
  }

  useEffect(() => {
    if (!fight) return
    const timer = setTimeout(() => {
      if (turn < fight.turns.length) {
        setTurn(turn + 1)
        playSfx('wood')
      } else settle(fight)
    }, (turn < fight.turns.length ? TURN_MS : TURN_MS * 1.4) / speed)
    return () => clearTimeout(timer)
  }, [fight, turn, speed])

  const team = x ? living(g).filter((d) => x.team.includes(d.id)) : []
  const shown = fight?.turns.slice(0, turn) ?? []
  const last = shown[shown.length - 1]
  const allyHp = last?.allyHp ?? x?.hp ?? 0
  const foeHp = last?.foeHp ?? fight?.foeMax ?? 0
  const lootClose = () => {
    setSummary(null)
    onClose()
  }

  return (
    <Modal title={t(`zone.${zoneId}.name`)}>
      {summary ? (
        <>
          <p className="mb-2 text-center font-serif text-lg font-bold text-jade">{t(`exp.${summary.result}`)}</p>
          <ul className="mb-3 grid gap-1 text-sm" data-testid="loot">
            <li className="tabular-nums">+{summary.stones} {t('common.stones')}</li>
            {summary.items.map((id, i) => (
              <li key={i} className="font-medium text-jade">+1 {t(`item.${id}.name`)}</li>
            ))}
          </ul>
          <InkButton className="w-full" onClick={lootClose} data-testid="loot-close">{t('common.continue')}</InkButton>
        </>
      ) : x ? (
        <>
          <ol className="mb-3 flex justify-between gap-1" data-testid="map">
            {x.map.map((row, i) => (
              <li key={i} className={`grid flex-1 justify-items-center gap-1 rounded-md border py-1 ${i === x.step ? 'border-cinnabar bg-cinnabar/10' : i < x.step ? 'border-jade bg-jade/15' : 'border-gold/50'}`}>
                {row.map((type, j) => {
                  const Icon = ICONS[type]
                  return <Icon key={j} className="size-4" aria-label={t(`node.${type}.name`)} />
                })}
              </li>
            ))}
          </ol>
          <div className="relative mb-2 grid grid-cols-2 gap-3 rounded-md bg-splash p-3 text-paper">
            <div className="min-w-0 text-center">
              <div key={`a${turn}`} className={`flex flex-wrap justify-center gap-0.5 ${last?.side === 'foe' ? 'animate-hit' : ''}`}>
                {team.map((d) => (
                  <img key={d.id} src={discipleAvatar(d.portrait, d.gender)} alt={discipleName(t, d)} className="size-9 rounded-full border border-gold" />
                ))}
              </div>
              <p className="my-1 text-xs tabular-nums">{t('exp.hp', { a: Math.round(allyHp), b: x.maxHp })}</p>
              <Bar value={allyHp} max={x.maxHp} color="bg-jade-2" />
            </div>
            <div className="text-center">
              <svg key={`f${turn}`} viewBox="0 0 48 40" className={`mx-auto h-10 ${last?.side === 'ally' ? 'animate-hit' : ''} ${fight ? '' : 'opacity-30'}`} aria-hidden>
                <path d="M6 36Q2 18 12 14L8 2l12 8h8L40 2l-4 12q10 4 6 22l-10-6-8 8-8-8z" fill="#9E3B33" stroke="#C5A265" strokeWidth="1.5" />
                <path d="M16 20l6 3m10-3l-6 3" stroke="#F5EFE4" strokeWidth="2" />
              </svg>
              <p className="my-1 text-xs tabular-nums">{fight ? t('exp.hp', { a: Math.round(foeHp), b: fight.foeMax }) : t('exp.quiet')}</p>
              <Bar value={fight ? foeHp : 0} max={fight?.foeMax ?? 1} color="bg-cinnabar" />
            </div>
            {last && (
              <span key={turn} className={`animate-float pointer-events-none absolute top-2 font-serif text-lg font-bold tabular-nums text-gold ${last.side === 'ally' ? 'right-[18%]' : 'left-[18%]'}`}>
                −{last.damage}
              </span>
            )}
          </div>
          <ul className="mb-2 h-14 overflow-hidden text-xs tabular-nums text-smoke" aria-live="polite">
            {fight
              ? shown.slice(-3).map((s, i) => <li key={turn - i}>{t(`exp.hit.${s.side}`, { n: s.damage })}</li>)
              : <li className="text-ink">{note || t('exp.ready')}</li>}
          </ul>
          <div className="mb-2 grid grid-cols-2 gap-2">
            {(x.map[x.step] ?? []).map((type, j) => {
              const Icon = ICONS[type]
              return (
                <InkButton key={j} variant="jade" className={x.map[x.step].length === 1 ? 'col-span-2' : ''} disabled={!!fight} onClick={() => enter(j)} data-testid={`node-${j}`}>
                  <Icon className="size-4 shrink-0" /> {t(`node.${type}.name`)}
                </InkButton>
              )
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <InkButton variant="ghost" onClick={() => setSpeed(speed === 1 ? 2 : 1)} data-testid="exp-speed">
              <Sparkles className="size-4" /> {speed}x
            </InkButton>
            <InkButton variant="ghost" disabled={x.tutorial} onClick={() => finish('retreat')} data-testid="retreat">{t('exp.retreat')}</InkButton>
          </div>
          <p className="mt-1 text-center text-xs tabular-nums text-smoke">{t('exp.collected', { n: x.stones, items: x.items.length })} · {t('zone.layer', { a: x.step + 1, b: x.map.length })}</p>
          <p className="sr-only">{t(`zone.${zoneOf(x.zone).id}.desc`)}</p>
        </>
      ) : null}
    </Modal>
  )
}
