import { GIFT_STONES, MAX_BUILDING, MAX_DISCIPLES, REFRESH_DAYS, SELL_RATE, START_STONES } from '../data/config'
import { ITEM_BY_ID, RECIPES } from '../data/items'
import { FOUNDER_KEYS } from '../data/names'
import { GRADE_RULES, LIFESPAN, MAX_LAYER } from '../data/realms'
import type { BuildingId, Candidate, Disciple, GameState, Rank, RelicId, Root } from '../types/game'
import { addLog, die, named, refreshCandidates, returnGear, detach } from './roster'
import { addCultivation, combatPower, hasRelic, highestRealm, isReadyForTribulation, living, masterOf, needOf } from './tick'

export { succeed, addLog } from './roster'

export const makeDisciple = (d: Partial<Disciple> & Pick<Disciple, 'id' | 'element' | 'portrait'>): Disciple => ({
  gender: 'm',
  isMaster: false,
  rank: 'inner',
  root: 'triple',
  age: 17,
  lifespan: LIFESPAN[0],
  realm: 0,
  layer: 1,
  cultivation: 0,
  training: false,
  weapon: null,
  armor: null,
  technique: null,
  parentId: 'master',
  hp: 100,
  fallen: false,
  ...d,
})

export function createNewGame(sectName: string, masterName: string, relic: RelicId, legacy = { points: 0, heirloom: null as RelicId | null }): GameState {
  const g: GameState = {
    version: 2,
    sectName,
    grade: 9,
    relic,
    heirloom: legacy.heirloom,
    legacy: legacy.points,
    stones: START_STONES,
    arrayLevel: 0,
    alchemyLevel: 0,
    libraryLevel: 0,
    recruitTokens: 0,
    days: 0,
    speed: 1,
    disciples: [
      makeDisciple({ id: 'master', name: masterName || undefined, nameKey: FOUNDER_KEYS.master, isMaster: true, rank: 'master', parentId: null, root: 'five', element: 'wood', age: 19, portrait: 1 }),
      makeDisciple({ id: 'tran', nameKey: FOUNDER_KEYS.tran, element: 'earth', age: 21, lifespan: 82, portrait: 2 }),
      makeDisciple({ id: 'to', gender: 'f', nameKey: FOUNDER_KEYS.to, root: 'dual', element: 'water', age: 17, lifespan: 88, portrait: 3 }),
    ],
    candidates: [],
    refreshAt: REFRESH_DAYS,
    nextId: 1,
    deceased: [],
    inventory: { qiPill: 1, spiritGrass: 3 },
    log: [{ year: 1, key: 'log.founded' }],
    expedition: null,
    ending: null,
    endless: false,
    isFirstTutorialRun: false,
    claimed: { loot: false, gift: false },
    ftue: { step: 1, sub: 0, completed: false },
    lastSavedAt: Date.now(),
  }
  refreshCandidates(g)
  return g
}

const find = (g: GameState, id: string) => g.disciples.find((d) => d.id === id && !d.fallen)

/* ───────── Công trình, đan phòng, phẩm cấp ───────── */

const BUILD_BASE: Record<BuildingId, number> = { array: 60, alchemy: 120, library: 150 }
export const buildingLevel = (g: GameState, id: BuildingId) => g[`${id}Level`]
export const buildingCost = (g: GameState, id: BuildingId) => BUILD_BASE[id] * (buildingLevel(g, id) + 1) ** 2

export function upgrade(g: GameState, id: BuildingId) {
  const cost = buildingCost(g, id)
  if (buildingLevel(g, id) >= MAX_BUILDING || g.stones < cost) return false
  g.stones -= cost
  g[`${id}Level`] += 1
  addLog(g, { key: `log.build.${id}`, n: buildingLevel(g, id) })
  return true
}

export const craftCost = (g: GameState, stones: number) => Math.round(stones * (1 - Math.max(0, g.alchemyLevel - 1) * 0.05))
export function canCraft(g: GameState, itemId: string) {
  const r = RECIPES.find((x) => x.item === itemId)!
  return g.alchemyLevel >= r.level && g.stones >= craftCost(g, r.stones) && Object.entries(r.materials).every(([m, n]) => (g.inventory[m] ?? 0) >= n)
}
export function craft(g: GameState, itemId: string) {
  if (!canCraft(g, itemId)) return false
  const r = RECIPES.find((x) => x.item === itemId)!
  g.stones -= craftCost(g, r.stones)
  for (const [m, n] of Object.entries(r.materials)) takeItem(g, m, n)
  give(g, itemId)
  addLog(g, { key: 'log.craft', item: itemId })
  return true
}

export function gradeStatus(g: GameState) {
  const next = g.grade - 1
  const rule = GRADE_RULES[next]
  if (!rule) return null
  const realm = highestRealm(g) >= rule.realm
  const members = living(g).length >= rule.members
  const stones = g.stones >= rule.cost
  return { next, rule, realm, members, stones, ok: realm && members && stones }
}
export function promote(g: GameState) {
  const s = gradeStatus(g)
  if (!s?.ok) return false
  g.stones -= s.rule.cost
  g.grade = s.next
  addLog(g, { key: 'log.promote', n: s.next })
  return true
}

/* ───────── Chiêu mộ ───────── */

const RECRUIT_FEE: Record<Root, number> = { five: 30, four: 60, triple: 120, dual: 300, heaven: 800 }
export const recruitFee = (c: Pick<Candidate, 'root'>) => RECRUIT_FEE[c.root]

export function recruit(g: GameState, id: string, useToken: boolean) {
  const c = g.candidates.find((x) => x.id === id)
  if (!c || living(g).length >= MAX_DISCIPLES) return false
  if (useToken) {
    if (g.recruitTokens < 1) return false
    g.recruitTokens -= 1
  } else {
    if (g.stones < recruitFee(c)) return false
    g.stones -= recruitFee(c)
  }
  const d = makeDisciple({ ...c, id: `d${g.nextId++}`, rank: 'outer', parentId: masterOf(g).id })
  g.disciples.push(d)
  g.candidates = g.candidates.filter((x) => x.id !== id)
  addLog(g, { key: 'log.recruit2', who: named(d) })
  return true
}
export const dismissCandidate = (g: GameState, id: string) => {
  g.candidates = g.candidates.filter((x) => x.id !== id)
}
export function refreshWithToken(g: GameState) {
  if (g.recruitTokens < 1) return false
  g.recruitTokens -= 1
  refreshCandidates(g)
  return true
}
export { refreshCandidates }

/* ───────── Môn nhân ───────── */

export function setTraining(g: GameState, id: string, value: boolean) {
  const d = find(g, id)
  if (d) d.training = value
}
export function setRank(g: GameState, id: string, rank: Rank) {
  const d = find(g, id)
  if (!d || d.isMaster || rank === 'master' || (rank === 'elder' && d.realm < 1)) return
  d.rank = rank
}
export function expel(g: GameState, id: string) {
  const d = find(g, id)
  if (!d || d.isMaster) return
  returnGear(g, d)
  addLog(g, { key: 'log.expel', who: named(d) })
  detach(g, d)
}

export function generationOf(g: GameState, d: Disciple): number {
  let depth = 1
  for (let p = d.parentId; p && depth < 10; depth++) p = g.disciples.find((x) => x.id === p)?.parentId ?? null
  return depth
}
const depthBelow = (g: GameState, id: string): number => 1 + Math.max(0, ...g.disciples.filter((x) => x.parentId === id).map((x) => depthBelow(g, x.id)))
const isAncestor = (g: GameState, id: string, of: Disciple) => {
  for (let p = of.parentId, i = 0; p && i < 10; i++) {
    if (p === id) return true
    p = g.disciples.find((x) => x.id === p)?.parentId ?? null
  }
  return false
}
/** Ai có thể bái người này làm sư: cây tối đa 3 đời, không vòng lặp */
export const pupilsFor = (g: GameState, teacher: Disciple) =>
  living(g).filter((d) => !d.isMaster && d.id !== teacher.id && d.parentId !== teacher.id && !isAncestor(g, d.id, teacher) && generationOf(g, teacher) + depthBelow(g, d.id) <= 3)

export function assignPupil(g: GameState, teacherId: string, pupilId: string) {
  const teacher = find(g, teacherId)
  if (!teacher || !pupilsFor(g, teacher).some((d) => d.id === pupilId)) return
  const pupil = find(g, pupilId)!
  pupil.parentId = teacherId
  addLog(g, { key: 'log.pupil', who: named(pupil) })
}

/* ───────── Kho đồ ───────── */

export function give(g: GameState, id: string, n = 1) {
  g.inventory[id] = (g.inventory[id] ?? 0) + n
}
export function takeItem(g: GameState, id: string, n = 1) {
  if ((g.inventory[id] ?? 0) < n) return false
  g.inventory[id] -= n
  if (g.inventory[id] <= 0) delete g.inventory[id]
  return true
}

/** Mặc trang bị hoặc học công pháp; món cũ trả về túi */
export function equip(g: GameState, discipleId: string, itemId: string) {
  const d = find(g, discipleId)
  const slot = ITEM_BY_ID[itemId]?.slot
  if (!d || !slot || !takeItem(g, itemId)) return
  const old = d[slot]
  if (old) give(g, old)
  d[slot] = itemId
  addLog(g, { key: slot === 'technique' ? 'log.learn' : 'log.equip', who: named(d), item: itemId })
}
export function unequip(g: GameState, discipleId: string, slot: 'weapon' | 'armor' | 'technique') {
  const d = find(g, discipleId)
  const id = d?.[slot]
  if (!d || !id) return
  give(g, id)
  d[slot] = null
}

export const pillBoost = (g: GameState) => (hasRelic(g, 'cauldron') ? 1.15 : 1) * (1 + g.alchemyLevel * 0.05)

export function usePillOn(g: GameState, discipleId: string, itemId: string) {
  const d = find(g, discipleId)
  if (!d || (itemId !== 'qiPill' && itemId !== 'longevityPill') || !takeItem(g, itemId)) return false
  if (itemId === 'qiPill') addCultivation(g, d, 100 * pillBoost(g))
  else d.lifespan += Math.round(10 * pillBoost(g))
  addLog(g, { key: 'log.pill', who: named(d), item: itemId })
  return true
}

export function buyItem(g: GameState, id: string) {
  const def = ITEM_BY_ID[id]
  if (!def || g.stones < def.price) return false
  g.stones -= def.price
  give(g, id)
  addLog(g, { key: 'log.buy', item: id, n: def.price })
  return true
}
export const sellPrice = (id: string) => Math.floor(ITEM_BY_ID[id].price * SELL_RATE)
export function sellItem(g: GameState, id: string) {
  if (!takeItem(g, id)) return
  g.stones += sellPrice(id)
  addLog(g, { key: 'log.sell', item: id, n: sellPrice(id) })
}

/* ───────── Độ kiếp ───────── */

const ROOT_CHANCE: Record<Root, number> = { five: 0.5, four: 0.52, triple: 0.55, dual: 0.58, heaven: 0.6 }
export const MIN_HP_FOR_TRIAL = 60
export const boltCount = (realm: number) => Math.min(5, 3 + realm)
export const pillChance = (g: GameState) => (hasRelic(g, 'cauldron') ? 0.23 : 0.2) + Math.min(0.02, g.alchemyLevel * 0.005)

export function tribulationChance(g: GameState, d: Disciple, usePill: boolean) {
  return Math.min(0.92, ROOT_CHANCE[d.root] + g.libraryLevel * 0.02 + (usePill ? pillChance(g) : 0))
}
/** Nguy cơ vẫn lạc khi thất bại: chỉ từ lôi kiếp Kim Đan trở lên */
export function deathRisk(d: Disciple, usePill: boolean, useTalisman: boolean) {
  if (d.realm < 1) return 0
  const base = 0.1 + d.realm * 0.1
  return useTalisman ? 0.03 : usePill ? base / 2 : base
}

export type TrialResult = 'win' | 'lose' | 'dead'

export function attemptTribulation(g: GameState, id: string, usePill: boolean, useTalisman: boolean, roll = Math.random(), fate = Math.random()): TrialResult | null {
  const d = find(g, id)
  if (!d || !isReadyForTribulation(g, d)) return null
  const pill = usePill && takeItem(g, 'foundationPill')
  const talisman = useTalisman && takeItem(g, 'heartTalisman')
  if (roll < tribulationChance(g, d, pill)) {
    d.realm += 1
    d.layer = 1
    d.cultivation = 0
    d.hp = 100
    d.lifespan = Math.max(d.lifespan, LIFESPAN[d.realm] + Math.floor(Math.random() * 11) - 5)
    addLog(g, { key: 'log.tribWin', who: named(d) })
    return 'win'
  }
  if (fate < deathRisk(d, pill, talisman)) {
    die(g, d, 'tribulation')
    return 'dead'
  }
  d.cultivation = Math.floor(needOf(g, d.realm, MAX_LAYER) * (0.7 + g.libraryLevel * 0.02))
  d.lifespan -= 2
  d.hp = 20
  addLog(g, { key: 'log.tribLose', who: named(d) })
  return 'lose'
}

/** Trợ lực của Mặc Lão, chỉ dùng trong bước hướng dẫn 5 */
export function assistToPeak(g: GameState) {
  const m = masterOf(g)
  if (m.realm > 0) return
  m.layer = MAX_LAYER
  m.cultivation = needOf(g, 0, MAX_LAYER)
  m.hp = 100
}

export function claimGift(g: GameState) {
  if (g.claimed.gift) return
  g.claimed.gift = true
  g.stones += GIFT_STONES
  g.recruitTokens += 1
  addLog(g, { key: 'log.gift', n: GIFT_STONES })
}

/* ───────── Đại Kiếp năm 100 ───────── */

export const CRISIS_POWER = 9000
export const sectPower = (g: GameState) => living(g).reduce((s, d) => s + combatPower(g, d), 0)
export const lastStandChance = (g: GameState) => Math.min(0.85, Math.max(0.05, (0.6 * sectPower(g)) / CRISIS_POWER))
export function lastStand(g: GameState, roll = Math.random()) {
  if (g.ending !== 'crisis') return
  const win = roll < lastStandChance(g)
  if (win) g.grade = Math.min(g.grade, 4)
  g.ending = win ? 'victory' : 'fallen'
  addLog(g, { key: win ? 'log.lastStandWin' : 'log.lastStandLose' })
}
export function goEndless(g: GameState) {
  g.ending = null
  g.endless = true
}
export const legacyEarned = (g: GameState) => 1 + (9 - g.grade) + Math.max(highestRealm(g), masterOf(g).realm) * 2
