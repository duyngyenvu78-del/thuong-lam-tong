import { EXPLORE_COOLDOWN_MS, GIFT_STONES, MAX_DISCIPLES, START_STONES } from '../data/config'
import { ITEM_BY_ID } from '../data/items'
import { FOUNDER_KEYS, RECRUIT_NAME_KEYS } from '../data/names'
import { layerNeed, MAX_LAYER, ZONES } from '../data/realms'
import type { Disciple, GameState, LogEntry, RelicId } from '../types/game'
import { addCultivation, calendar } from './tick'

const disciple = (d: Partial<Disciple> & Pick<Disciple, 'id' | 'element' | 'portrait'>): Disciple => ({
  isMaster: false,
  root: 'triple',
  age: 17,
  lifespan: 120,
  realm: 0,
  layer: 1,
  cultivation: 0,
  training: false,
  weapon: null,
  ...d,
})

export function createNewGame(sectName: string, masterName: string, relic: RelicId): GameState {
  return {
    version: 1,
    sectName,
    grade: 9,
    relic,
    stones: START_STONES,
    arrayLevel: 0,
    recruitTokens: 0,
    days: 0,
    speed: 1,
    disciples: [
      disciple({ id: 'master', name: masterName, nameKey: FOUNDER_KEYS.master, isMaster: true, root: 'five', element: 'wood', age: 19, portrait: 1 }),
      disciple({ id: 'tran', nameKey: FOUNDER_KEYS.tran, element: 'earth', age: 21, portrait: 2 }),
      disciple({ id: 'to', nameKey: FOUNDER_KEYS.to, root: 'dual', element: 'water', age: 17, portrait: 3 }),
    ],
    inventory: { qiPill: 1, spiritGrass: 3 },
    log: [{ year: 1, key: 'log.founded' }],
    exploreReadyAt: 0,
    isFirstTutorialRun: false,
    claimed: { loot: false, gift: false },
    ftue: { step: 1, sub: 0, completed: false },
    lastSavedAt: Date.now(),
  }
}

export function addLog(g: GameState, entry: Omit<LogEntry, 'year'>) {
  g.log = [{ year: calendar(g.days).year, ...entry }, ...g.log].slice(0, 50)
}

const master = (g: GameState) => g.disciples.find((d) => d.isMaster)!
export const arrayCost = (level: number) => 60 * (level + 1) ** 2

export function upgradeArray(g: GameState) {
  const cost = arrayCost(g.arrayLevel)
  if (g.stones < cost) return false
  g.stones -= cost
  g.arrayLevel += 1
  addLog(g, { key: 'log.array', n: g.arrayLevel })
  return true
}

export const overRealmFactor = (realm: number, zoneRealm: number) => (realm > zoneRealm ? 0.3 : 1)

export function winChance(g: GameState, zoneRealm: number) {
  const m = master(g)
  const power = (1 + m.realm * 2 + m.layer * 0.08 + (m.weapon ? 0.25 : 0)) * (g.relic === 'sword' ? 1.12 : 1)
  return Math.min(0.95, Math.max(0.1, (0.55 * power) / (1 + zoneRealm * 2)))
}

export interface ExploreResult {
  win: boolean
  stones: number
  items: string[]
  reduced: boolean
}

export function explore(g: GameState, zoneId: string, tutorial: boolean, roll = Math.random()): ExploreResult {
  const zone = ZONES.find((z) => z.id === zoneId)!
  g.isFirstTutorialRun = tutorial && !g.claimed.loot
  const win = tutorial || roll < winChance(g, zone.realm)
  const factor = overRealmFactor(master(g).realm, zone.realm)
  const stones = win ? Math.round(zone.reward * factor) : 0
  const items: string[] = []
  if (g.isFirstTutorialRun) {
    items.push('greenwoodSword', 'foundationPill')
    g.claimed.loot = true
    g.isFirstTutorialRun = false
  } else if (win && roll < 0.35 * factor) {
    items.push('spiritGrass')
  }
  g.stones += stones
  for (const id of items) g.inventory[id] = (g.inventory[id] ?? 0) + 1
  g.exploreReadyAt = Date.now() + EXPLORE_COOLDOWN_MS
  addLog(g, { key: win ? 'log.exploreWin' : 'log.exploreLose', n: stones })
  return { win, stones, items, reduced: factor < 1 }
}

function takeItem(g: GameState, id: string) {
  if (!g.inventory[id]) return false
  g.inventory[id] -= 1
  if (g.inventory[id] <= 0) delete g.inventory[id]
  return true
}

export function equip(g: GameState, itemId: string) {
  const m = master(g)
  if (ITEM_BY_ID[itemId]?.category !== 'equipment' || !takeItem(g, itemId)) return
  if (m.weapon) g.inventory[m.weapon] = (g.inventory[m.weapon] ?? 0) + 1
  m.weapon = itemId
  addLog(g, { key: 'log.equip', who: m.id, item: itemId })
}

export function unequip(g: GameState) {
  const m = master(g)
  if (!m.weapon) return
  g.inventory[m.weapon] = (g.inventory[m.weapon] ?? 0) + 1
  m.weapon = null
}

export function useQiPill(g: GameState) {
  if (!takeItem(g, 'qiPill')) return
  addCultivation(master(g), 100 * (g.relic === 'cauldron' ? 1.15 : 1))
  addLog(g, { key: 'log.pill', who: 'master', item: 'qiPill' })
}

export function buyItem(g: GameState, id: string) {
  const def = ITEM_BY_ID[id]
  if (!def || g.stones < def.price) return false
  g.stones -= def.price
  g.inventory[id] = (g.inventory[id] ?? 0) + 1
  addLog(g, { key: 'log.buy', item: id, n: def.price })
  return true
}

export function tribulationChance(g: GameState, usePill: boolean) {
  const pill = usePill ? 0.25 * (g.relic === 'cauldron' ? 1.15 : 1) : 0
  return Math.min(0.9, 0.5 + pill + (master(g).weapon ? 0.05 : 0))
}

export function attemptTribulation(g: GameState, usePill: boolean, roll = Math.random()) {
  const chance = tribulationChance(g, usePill && !!g.inventory.foundationPill)
  if (usePill) takeItem(g, 'foundationPill')
  const m = master(g)
  const success = roll < chance
  if (success) {
    Object.assign(m, { realm: 1, layer: 1, cultivation: 0, lifespan: m.lifespan + 80 })
  } else {
    m.cultivation = Math.floor(layerNeed(m.realm, MAX_LAYER) * 0.7)
    m.lifespan -= 2
  }
  addLog(g, { key: success ? 'log.tribWin' : 'log.tribLose', who: m.id })
  return success
}

/** Trợ lực của Mặc Lão, chỉ dùng trong bước hướng dẫn 5 */
export function assistToPeak(g: GameState) {
  const m = master(g)
  if (m.realm > 0) return
  m.layer = MAX_LAYER
  m.cultivation = layerNeed(0, MAX_LAYER)
}

export function claimGift(g: GameState) {
  if (g.claimed.gift) return
  g.claimed.gift = true
  g.stones += GIFT_STONES
  g.recruitTokens += 1
  addLog(g, { key: 'log.gift', n: GIFT_STONES })
}

export function recruit(g: GameState) {
  if (g.recruitTokens < 1 || g.disciples.length >= MAX_DISCIPLES) return
  g.recruitTokens -= 1
  const i = g.disciples.length - 3
  const d = disciple({
    id: `r${i + 1}`,
    nameKey: RECRUIT_NAME_KEYS[i % RECRUIT_NAME_KEYS.length],
    element: (['fire', 'metal', 'water', 'earth', 'wood'] as const)[i % 5],
    age: 15 + (i % 4),
    portrait: 4 + i,
  })
  g.disciples.push(d)
  addLog(g, { key: 'log.recruit', who: d.id })
}
