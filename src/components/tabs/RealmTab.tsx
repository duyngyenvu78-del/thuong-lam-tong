import { Lock } from 'lucide-react'
import { useState } from 'react'
import { REALM_KEYS, ZONES, type Zone } from '../../data/realms'
import { discipleName, useStore } from '../../store'
import { discipleAvatar } from '../../systems/avatar'
import { cultivationFactor, MIN_HP_TO_GO, startExpedition, stoneFactor, teamSlots, zoneUnlocked } from '../../systems/expedition'
import { combatPower, isCultivator, living, masterOf } from '../../systems/tick'
import type { Disciple } from '../../types/game'
import InkButton from '../common/InkButton'
import InkFrame from '../common/InkFrame'
import ExpeditionModal from '../realm/ExpeditionModal'

const SLOT_UNLOCK = [2, 3, 4, 5]

export default function RealmTab() {
  const { t, game, update, emit, toast } = useStore()
  const g = game!
  const slots = teamSlots(g)
  const master = masterOf(g)
  const tutorial = !g.ftue.completed && g.ftue.step === 3
  const fit = (d: Disciple) => isCultivator(d) && (d.hp >= MIN_HP_TO_GO || tutorial)
  const [picked, setPicked] = useState<string[] | null>(null)
  // Chuyến đang dở (kể cả sau khi tải lại) phải giữ hộp thoại tới khi người chơi đóng bảng thu hoạch
  const [open, setOpen] = useState(() => g.expedition !== null)
  // Mặc định: Chưởng môn rồi tới người khỏe, lấp đầy số ô đang mở
  const auto = [...living(g)].sort((a, b) => Number(b.isMaster) - Number(a.isMaster) || b.realm - a.realm || b.layer - a.layer).filter(fit)
  const team = (picked ? living(g).filter((d) => picked.includes(d.id) && fit(d)) : auto).slice(0, slots)
  const ids = team.map((d) => d.id)

  const toggle = (id: string) => {
    if (ids.includes(id)) setPicked(ids.filter((x) => x !== id))
    else if (ids.length < slots) setPicked([...ids, id])
    else toast(t('zone.teamFull', { n: slots }))
  }

  const run = (zone: Zone) => {
    if (!update((state) => startExpedition(state, zone.id, ids, tutorial))) return toast(t(team.length ? 'common.notEnough' : 'zone.noTeam'))
    setOpen(true)
  }

  const badge = (z: Zone) => {
    const diff = Math.max(0, ...team.map((d) => d.realm - z.realm))
    if (!diff) return null
    return (
      <p className="mb-1 rounded border border-cinnabar bg-cinnabar/10 px-2 py-1 text-xs font-bold tabular-nums text-cinnabar" data-testid={`penalty-${z.id}`}>
        {t('zone.penalty', { a: stoneFactor(diff).toFixed(2), b: cultivationFactor(diff).toFixed(2) })}
      </p>
    )
  }

  return (
    <div className="grid h-full grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-6">
      <p className="rounded-md border border-gold/50 bg-paper-2 p-2 text-xs">{t('zone.ruleV2')}</p>
      <InkFrame>
        <p className="mb-1 flex justify-between gap-2 text-sm">
          <b className="font-serif">{t('zone.team')}</b>
          <span className="tabular-nums text-smoke">{team.length}/{slots}</span>
        </p>
        <div className="mb-2 grid grid-cols-6 gap-1">
          {Array.from({ length: 6 }, (_, i) => {
            const d = team[i]
            return (
              <div key={i} className={`grid aspect-square place-items-center overflow-hidden rounded-md border ${i < slots ? 'border-gold-2' : 'border-dashed border-smoke/50 bg-paper-2'}`} title={i >= slots ? t('zone.slotLocked', { realm: t(REALM_KEYS[SLOT_UNLOCK[i - 2]]) }) : undefined}>
                {d ? <img src={discipleAvatar(d.portrait, d.gender)} alt={discipleName(t, d)} className="size-full" /> : i >= slots && <Lock className="size-4 text-smoke" />}
              </div>
            )
          })}
        </div>
        {slots < 6 && <p className="mb-2 text-xs text-smoke">{t('zone.nextSlot', { realm: t(REALM_KEYS[SLOT_UNLOCK[slots - 2]]) })}</p>}
        <div className="flex flex-wrap gap-1">
          {living(g).map((d) => (
            <button key={d.id} type="button" aria-pressed={ids.includes(d.id)} disabled={!fit(d)} onClick={() => toggle(d.id)} data-testid={`team-${d.id}`} className={`min-h-9 rounded-md border px-2 text-left text-xs disabled:opacity-45 ${ids.includes(d.id) ? 'border-jade bg-jade text-paper' : 'border-gold/60'}`}>
              {discipleName(t, d)} <span className="tabular-nums opacity-80">· {isCultivator(d) ? `${t(REALM_KEYS[d.realm])} · ${Math.floor(d.hp)}%` : t('rank.outer')}</span>
            </button>
          ))}
        </div>
        {!g.disciples.some((d) => d.id === master.id && ids.includes(d.id)) && <p className="mt-1 text-xs text-smoke">{t('zone.noMaster')}</p>}
      </InkFrame>
      {ZONES.map((z) => {
        const unlocked = zoneUnlocked(g, z)
        return (
          <InkFrame key={z.id} className={unlocked ? '' : 'opacity-60'} data-testid={`zone-${z.id}`}>
            <p className="flex items-center gap-2 font-serif font-bold">
              {!unlocked && <Lock className="size-4 shrink-0" />}
              {t(`zone.${z.id}.name`)}
            </p>
            <p className="text-xs text-smoke">{t(`zone.${z.id}.desc`)}</p>
            <p className="my-1 text-xs tabular-nums">{t('zone.infoV2', { realm: t(REALM_KEYS[z.realm]), fee: z.fee, lt: z.reward })}</p>
            {unlocked ? (
              <>
                {badge(z)}
                <p className="mb-1 text-xs tabular-nums text-smoke">{t('zone.power', { n: team.reduce((s, d) => s + combatPower(g, d), 0) })}</p>
                <InkButton
                  variant="primary"
                  className="w-full"
                  disabled={!team.length || (!tutorial && g.stones < z.fee) || !!g.expedition}
                  onClick={() => run(z)}
                  data-ftue-target={`explore-${z.id}`}
                  data-testid={`explore-${z.id}`}
                >
                  {tutorial ? t('zone.send') : t('zone.go', { fee: z.fee })}
                </InkButton>
              </>
            ) : (
              <p className="text-xs text-cinnabar">{t('zone.lockedBy', { realm: t(REALM_KEYS[z.realm]) })}</p>
            )}
          </InkFrame>
        )
      })}
      {open && (
        <ExpeditionModal
          onClose={() => {
            setOpen(false)
            emit('explore:done')
          }}
        />
      )}
    </div>
  )
}
