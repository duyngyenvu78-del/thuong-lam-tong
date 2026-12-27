import { DAYS_PER_SECOND, DAYS_PER_YEAR, DEADLINE_YEAR, GOAL_GRADE, LIFESPAN_WARNING, OFFLINE_CAP_SECONDS, OFFLINE_EFFICIENCY, REFRESH_DAYS } from '../data/config'
import { ITEM_BY_ID } from '../data/items'
import { layerNeed, MAX_LAYER, MAX_REALM, REALM_POWER } from '../data/realms'
import type { Disciple, GameState, Named, RelicId, Root, Slot } from '../types/game'
import { die, refreshCandidates } from './roster'

export const hasRelic = (g: GameState, id: RelicId) => g.relic === id || g.heirloom === id
export const living = (g: GameState) => g.disciples.filter((d) => !d.fallen)
export const masterOf = (g: GameState) => g.disciples.find((d) => d.isMaster)!
export const highestRealm = (g: GameState) => Math.max(0, ...living(g).map((d) => d.realm))

const ROOT_SPEED: Record<Root, number> = { five: 0.8, four: 0.9, triple: 1, dual: 1.3, heaven: 1.8 }
const ROOT_WAGE: Record<Root, number> = { five: 0.8, four: 0.9, triple: 1, dual: 1.4, heaven: 2 }
const RANK_WAGE = { master: 0, elder: 0.6, inner: 0.3, outer: 0.15 }
const RANK_SPEED = { master: 1, elder: 1.1, inner: 1, outer: 0.85 }
export const TRAINING_COST = 0.3

export const wage = (d: Pick<Disciple, 'rank' | 'root' | 'realm'>) => RANK_WAGE[d.rank] * ROOT_WAGE[d.root] * (1 + d.realm * 0.6)

export function economy(g: GameState) {
  const bonus = (hasRelic(g, 'compass') ? 1.15 : 1) * (1 + g.legacy * 0.02)
  const vein = 1.5 * bonus
  const array = g.arrayLevel * bonus
  const wages = living(g).reduce((s, d) => s + wage(d), 0)
  const training = living(g).filter((d) => d.training).length * TRAINING_COST
  const upkeep = g.arrayLevel * 0.15 + g.alchemyLevel * 0.1 + g.libraryLevel * 0.1
  const income = vein + array
  const expense = wages + training + upkeep
  return { income, expense, net: income - expense, vein, array, wages, training, upkeep }
}

/** Hệ số trùng ngũ hành khi mặc đồ / học công pháp */
export const affinity = (d: Pick<Disciple, 'element'>, itemId: string) => (ITEM_BY_ID[itemId].element === d.element ? 1.15 : 1)
export const gearPower = (d: Disciple, slot: Slot) => {
  const id = d[slot]
  return id ? (ITEM_BY_ID[id].power ?? 0) * affinity(d, id) : 0
}

export const attackOf = (g: GameState, d: Disciple) =>
  ((10 + d.layer * 2) * REALM_POWER[d.realm] + gearPower(d, 'weapon')) * (hasRelic(g, 'sword') ? 1.12 : 1) * (1 + gearPower(d, 'technique') / 200)
export const healthOf = (d: Disciple) => (60 + d.layer * 6) * REALM_POWER[d.realm] + gearPower(d, 'armor') * 4
export const combatPower = (g: GameState, d: Disciple) => Math.round(attackOf(g, d) * 2 + healthOf(d) / 3)

/** Tu vi cần cho tầng hiện tại, Tàng Kinh Các giảm hao phí */
export const needOf = (g: GameState, realm: number, layer: number) => Math.round(layerNeed(realm, layer) * (1 - g.libraryLevel * 0.03))

export function cultivationRate(g: GameState, d: Disciple) {
  return (
    ROOT_SPEED[d.root] * RANK_SPEED[d.rank] *
    (1 + g.arrayLevel * 0.2) *
    (d.training ? 1.5 : 1) *
    (1 + gearPower(d, 'technique') / 100) *
    (hasRelic(g, 'cauldron') ? 1.15 : 1) *
    (1 + g.legacy * 0.02) *
    (g.stones <= 0 && economy(g).net < 0 ? 0.7 : 1)
  )
}

/** Cộng tu vi, tự lên tầng; dừng ở tầng 10 chờ độ kiếp */
export function addCultivation(g: GameState, d: Disciple, amount: number) {
  d.cultivation += amount
  while (d.layer < MAX_LAYER && d.cultivation >= needOf(g, d.realm, d.layer)) {
    d.cultivation -= needOf(g, d.realm, d.layer)
    d.layer += 1
  }
  if (d.layer >= MAX_LAYER) d.cultivation = Math.min(d.cultivation, needOf(g, d.realm, MAX_LAYER))
}

export const isPeak = (g: GameState, d: Disciple) => !d.fallen && d.layer >= MAX_LAYER && d.cultivation >= needOf(g, d.realm, MAX_LAYER)
export const isReadyForTribulation = (g: GameState, d: Disciple) => d.realm < MAX_REALM && isPeak(g, d)
export const isFading = (d: Disciple) => !d.fallen && d.lifespan - d.age < LIFESPAN_WARNING
/** Đang chờ người chơi quyết định thì thời gian đứng lại */
export const isBlocked = (g: GameState) => g.ending !== null || masterOf(g).fallen

/** Một nhịp online (sửa trực tiếp trên bản sao). Trả về những người vừa tọa hóa. */
export function tick(g: GameState, seconds: number): Named[] {
  if (isBlocked(g)) return []
  g.stones = Math.max(0, g.stones + economy(g).net * seconds)
  g.days += DAYS_PER_SECOND * seconds
  for (const d of living(g)) {
    d.age += (DAYS_PER_SECOND * seconds) / DAYS_PER_YEAR
    d.hp = Math.min(100, d.hp + seconds)
    addCultivation(g, d, cultivationRate(g, d) * seconds)
  }
  const dead = living(g).filter((d) => d.age >= d.lifespan)
  for (const d of dead) die(g, d, 'age')
  if (g.days >= g.refreshAt) {
    refreshCandidates(g)
    g.refreshAt = g.days + REFRESH_DAYS
  }
  if (!g.endless && !g.ending && calendar(g.days).year >= DEADLINE_YEAR) g.ending = g.grade <= GOAL_GRADE ? 'victory' : 'crisis'
  return dead
}

const progress = (g: GameState, d: Disciple) => {
  let total = d.cultivation
  for (let layer = 1; layer < d.layer; layer++) total += needOf(g, d.realm, layer)
  return total
}

/** Thu hoạch bế quan (30% khi đang chơi): không cộng tuổi, không trôi lịch. Trả về phần thực nhận. */
export function applyOffline(g: GameState, multiplier: number, now = Date.now()) {
  const seconds = Math.min(OFFLINE_CAP_SECONDS, Math.max(0, (now - g.lastSavedAt) / 1000))
  const stopped = isBlocked(g)
  const stones = stopped ? 0 : Math.floor(Math.max(0, economy(g).net) * seconds * OFFLINE_EFFICIENCY) * multiplier
  let cultivation = 0
  for (const d of stopped ? [] : living(g)) {
    const before = progress(g, d)
    addCultivation(g, d, cultivationRate(g, d) * seconds * OFFLINE_EFFICIENCY * multiplier)
    cultivation += progress(g, d) - before
    d.hp = 100
  }
  g.stones += stones
  g.lastSavedAt = now
  return { seconds, stones, cultivation: Math.floor(cultivation) }
}

export function calendar(days: number) {
  const d = Math.floor(days)
  return {
    year: Math.floor(d / DAYS_PER_YEAR) + 1,
    month: Math.floor((d % DAYS_PER_YEAR) / 30) + 1,
    day: (d % 30) + 1,
  }
}
