import { DAYS_PER_SECOND, DAYS_PER_YEAR, DEADLINE_YEAR, GOAL_GRADE, LIFESPAN_WARNING, OFFLINE_CAP_SECONDS, OFFLINE_EFFICIENCY, REFRESH_DAYS, SELL_RATE } from '../data/config'
import { ITEM_BY_ID } from '../data/items'
import { layerNeed, MAX_LAYER, MAX_REALM, REALM_POWER } from '../data/realms'
import { AURA_OF, AURA_VALUE, FX, type AuraKind } from '../data/traits'
import type { Ancestor, Disciple, GameState, Job, Named, RelicId, Root, Slot, TraitId } from '../types/game'
import { die, refreshCandidates } from './roster'

export const hasRelic = (g: GameState, id: RelicId) => g.relic === id || g.heirloom === id
export const living = (g: GameState) => g.disciples.filter((d) => !d.fallen)
export const masterOf = (g: GameState) => g.disciples.find((d) => d.isMaster)!
export const highestRealm = (g: GameState) => Math.max(0, ...living(g).map((d) => d.realm))

const ROOT_SPEED: Record<Root, number> = { five: 0.8, four: 0.9, triple: 1, dual: 1.3, heaven: 1.8 }
const ROOT_WAGE: Record<Root, number> = { five: 0.8, four: 0.9, triple: 1, dual: 1.4, heaven: 2 }
const RANK_WAGE = { master: 0, elder: 0.6, core: 0.45, inner: 0.3, outer: 0.15 }
const RANK_SPEED = { master: 1, elder: 1.1, core: 1.2, inner: 1, outer: 0.85 }
export const TRAINING_COST = 0.3

export const hasTrait = (d: { traits: readonly TraitId[]; inherited?: { trait: TraitId } | null }, id: TraitId) => d.traits.includes(id) || d.inherited?.trait === id
export const lifespanFactor = (d: { traits: readonly TraitId[]; inherited?: { trait: TraitId } | null }) => (hasTrait(d, 'longevity') ? 1 + FX.longevity : 1)

export const wage = (d: Pick<Disciple, 'rank' | 'root' | 'realm' | 'traits'>) =>
  RANK_WAGE[d.rank] * ROOT_WAGE[d.root] * (1 + d.realm * 0.6) * (hasTrait(d, 'greedy') ? 1 + FX.greedy : 1)

/* ───────── Hương Hỏa Đài ───────── */

export const auraOf = (a: Ancestor): { kind: AuraKind; value: number } => {
  const kind = AURA_OF[a.traits[0]]
  const [base, step] = AURA_VALUE[kind]
  return { kind, value: base + step * a.realm }
}
export function auras(g: GameState): Record<AuraKind, number> {
  const total = { trial: 0, damage: 0, cultivation: 0, income: 0 }
  for (const id of g.shrineSlotIds) {
    const a = g.ancestors.find((x) => x.id === id)
    if (!a) continue
    const { kind, value } = auraOf(a)
    total[kind] += value / 100
  }
  return total
}

/* ───────── Việc ngoại môn ───────── */

export const workers = (g: GameState, job: Job) => living(g).filter((d) => d.workAssignment === job)
/** Số chỗ của mỗi ô mở theo cấp công trình tương ứng */
export const JOB_BUILDING = { farm: 'alchemyLevel', mine: 'arrayLevel', shop: 'libraryLevel' } as const
export const jobSlots = (g: GameState, job: Job) => Math.min(3, 1 + Math.floor(g[JOB_BUILDING[job]] / 2))

export function workMultiplier(d: Disciple, job: Job) {
  let m = 1 + d.realm * 0.5
  if (job !== 'shop' && hasTrait(d, 'honest')) m *= 1 + FX.honest
  if (job === 'farm' && hasTrait(d, 'pillSage')) m *= 1 + FX.pillSage
  if (job === 'farm' && hasTrait(d, 'heavyHand')) m *= 1 - FX.heavyPill
  return m
}
const output = (g: GameState, job: Job, base: number) => workers(g, job).reduce((s, d) => s + base * workMultiplier(d, job), 0)
export const materialRates = (g: GameState) => ({ spiritGrass: output(g, 'farm', 1 / 60), redIron: output(g, 'mine', 1 / 120) })

export function economy(g: GameState) {
  const bonus = (hasRelic(g, 'compass') ? 1.15 : 1) * (1 + g.legacy * 0.02) * (1 + auras(g).income)
  const vein = 1.5 * bonus
  const array = g.arrayLevel * bonus
  const mine = output(g, 'mine', 0.5) * bonus
  const shop = output(g, 'shop', 0.3) * bonus
  const wages = living(g).reduce((s, d) => s + wage(d), 0)
  const training = living(g).filter((d) => d.training).length * TRAINING_COST
  const upkeep = g.arrayLevel * 0.15 + g.alchemyLevel * 0.1 + g.libraryLevel * 0.1
  const clerks = workers(g, 'shop')
  const discount = Math.min(0.3, clerks.length * 0.04 + (clerks.some((d) => hasTrait(d, 'merchant')) ? FX.merchantDiscount : 0))
  const saved = (wages + upkeep) * discount
  const income = vein + array + mine + shop
  const expense = wages + training + upkeep - saved
  return { income, expense, net: income - expense, vein, array, mine, shop, wages, training, upkeep, saved }
}

/** Hệ số trùng ngũ hành khi mặc đồ / học công pháp */
export const affinity = (d: Pick<Disciple, 'element'>, itemId: string) => (ITEM_BY_ID[itemId].element === d.element ? 1.15 : 1)
export const gearPower = (d: Disciple, slot: Slot) => {
  const id = d[slot]
  return id ? (ITEM_BY_ID[id].power ?? 0) * affinity(d, id) : 0
}

export const attackOf = (g: GameState, d: Disciple) =>
  ((10 + d.layer * 2) * REALM_POWER[d.realm] + gearPower(d, 'weapon')) *
  (hasRelic(g, 'sword') ? 1.12 : 1) *
  (1 + gearPower(d, 'technique') / 200) *
  (hasTrait(d, 'swordHeart') ? 1 + FX.sword : 1) *
  (1 + auras(g).damage)
export const healthOf = (d: Disciple) => ((60 + d.layer * 6) * REALM_POWER[d.realm] + gearPower(d, 'armor') * 4) * (hasTrait(d, 'frail') ? 1 - FX.frail : 1)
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
    (hasTrait(d, 'keen') ? 1 + FX.keen : 1) *
    (hasTrait(d, 'sleepy') ? 1 - FX.sleepySlow : 1) *
    (d.workAssignment ? 0.5 : 1) *
    (1 + auras(g).cultivation) *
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
/** Ngoại môn lo tạp vụ: muốn đi bí cảnh hay độ kiếp phải thăng Nội môn */
export const isCultivator = (d: Disciple) => d.rank !== 'outer'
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
  produce(g, seconds)
  const dead = living(g).filter((d) => d.age >= d.lifespan)
  for (const d of dead) die(g, d, 'age')
  if (g.days >= g.refreshAt) {
    refreshCandidates(g)
    g.refreshAt = g.days + REFRESH_DAYS
  }
  if (!g.endless && !g.ending && calendar(g.days).year >= DEADLINE_YEAR) g.ending = g.grade <= GOAL_GRADE ? 'victory' : 'crisis'
  return dead
}

/** Dược thảo, đá luyện khí và việc bán đồ đánh dấu của Thương Lầu */
function produce(g: GameState, seconds: number) {
  const rates = materialRates(g)
  const buffer = g.workBuffer
  for (const key of ['spiritGrass', 'redIron'] as const) {
    buffer[key] += rates[key] * seconds
    const whole = Math.floor(buffer[key])
    if (!whole) continue
    buffer[key] -= whole
    g.inventory[key] = (g.inventory[key] ?? 0) + whole
  }
  buffer.sale = Math.min(1, buffer.sale + (workers(g, 'shop').length * seconds) / 20)
  if (buffer.sale < 1) return
  const id = g.junk.find((x) => g.inventory[x])
  if (!id) return
  buffer.sale = 0
  g.inventory[id] -= 1
  if (!g.inventory[id]) delete g.inventory[id]
  g.stones += Math.floor(ITEM_BY_ID[id].price * SELL_RATE)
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
  let materials = 0
  const rates = materialRates(g)
  for (const key of ['spiritGrass', 'redIron'] as const) {
    const total = g.workBuffer[key] + (stopped ? 0 : rates[key] * seconds * OFFLINE_EFFICIENCY * multiplier)
    const whole = Math.floor(total)
    g.workBuffer[key] = total - whole
    if (whole) g.inventory[key] = (g.inventory[key] ?? 0) + whole
    materials += whole
  }
  g.lastSavedAt = now
  return { seconds, stones, cultivation: Math.floor(cultivation), materials }
}

export function calendar(days: number) {
  const d = Math.floor(days)
  return {
    year: Math.floor(d / DAYS_PER_YEAR) + 1,
    month: Math.floor((d % DAYS_PER_YEAR) / 30) + 1,
    day: (d % 30) + 1,
  }
}
