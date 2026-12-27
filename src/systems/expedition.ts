/** Chuyến thám hiểm roguelite 6 tầng */
import { ITEMS } from '../data/items'
import { layerNeed, REALM_POWER, ZONES, type Zone } from '../data/realms'
import { FX } from '../data/traits'
import type { Disciple, Expedition, GameState, NodeType, TraitId } from '../types/game'
import { give } from './engine'
import { addLog, pick } from './roster'
import { addCultivation, attackOf, hasTrait, healthOf, highestRealm, isCultivator, living, masterOf } from './tick'

export const MIN_HP_TO_GO = 40
export const teamSlots = (g: GameState) => 2 + [2, 3, 4, 5].filter((r) => highestRealm(g) >= r).length
export const zoneUnlocked = (g: GameState, z: Zone) => highestRealm(g) >= z.realm
export const zoneOf = (id: string) => ZONES.find((z) => z.id === id)!

/** Phạt vượt cấp: linh thạch tính theo người cao nhất đội, tu vi theo từng người */
export const stoneFactor = (diff: number) => (diff > 0 ? 1 / (1 + 0.72 * diff) : 1)
export const cultivationFactor = (diff: number) => (diff > 0 ? 0.35 ** diff : 1)
export const teamStoneFactor = (team: Disciple[], z: Zone) => stoneFactor(Math.max(0, ...team.map((d) => d.realm - z.realm)))

/** Tỉ lệ người trong đội mang một Mệnh */
const share = (team: Disciple[], id: TraitId) => team.filter((d) => hasTrait(d, id)).length / Math.max(1, team.length)

export const teamHealth = (team: Disciple[]) => Math.round(team.reduce((s, d) => s + healthOf(d), 0))

function makeMap(tutorial: boolean): NodeType[][] {
  const any = () => pick<NodeType>(['beast', 'beast', 'fortune', 'trap', 'spring'])
  const fork = () => {
    const left = any()
    let right = any()
    while (right === left) right = any()
    return [left, right]
  }
  if (tutorial) return [['beast'], ['fortune'], ['trap', 'spring'], ['beast', 'fortune'], ['spring'], ['boss']]
  return [['beast'], [any()], fork(), fork(), [pick<NodeType>(['spring', 'fortune', 'beast'])], ['boss']]
}

export function startExpedition(g: GameState, zoneId: string, ids: string[], tutorial: boolean) {
  const zone = zoneOf(zoneId)
  const team = living(g)
    .filter((d) => ids.includes(d.id) && isCultivator(d) && (tutorial || d.hp >= MIN_HP_TO_GO))
    .slice(0, teamSlots(g))
  const fee = tutorial ? 0 : zone.fee
  if (g.expedition || !team.length || !zoneUnlocked(g, zone) || g.stones < fee) return false
  g.stones -= fee
  const max = teamHealth(team)
  g.isFirstTutorialRun = tutorial && !g.claimed.loot
  g.expedition = {
    zone: zoneId,
    team: team.map((d) => d.id),
    step: 0,
    map: makeMap(tutorial),
    hp: Math.round((max * team.reduce((s, d) => s + (tutorial ? 100 : d.hp), 0)) / (team.length * 100)),
    maxHp: max,
    tutorial,
    stones: 0,
    items: [],
  }
  return true
}

export interface Turn {
  side: 'ally' | 'foe'
  damage: number
  allyHp: number
  foeHp: number
}
export interface NodeOutcome {
  type: NodeType
  win: boolean
  turns: Turn[]
  foeMax: number
  hp: number
  stones: number
  cultivation: number
  items: string[]
}

const members = (g: GameState, x: Expedition) => living(g).filter((d) => x.team.includes(d.id))

/** Tính trước kết quả một nút; chỉ ghi vào state khi trận diễn xong */
export function resolveNode(g: GameState, choice: number, random = Math.random): NodeOutcome {
  const x = g.expedition!
  const zone = zoneOf(x.zone)
  const type = x.map[x.step][choice] ?? x.map[x.step][0]
  const team = members(g, x)
  const factor = teamStoneFactor(team, zone)
  const out: NodeOutcome = { type, win: true, turns: [], foeMax: 0, hp: x.hp, stones: 0, cultivation: 0, items: [] }
  const reward = (part: number) => (out.stones = Math.round(zone.reward * part * factor))
  const luck = team.some((d) => hasTrait(d, 'lucky')) ? 1 + FX.lucky : 1

  if (type === 'beast' || type === 'boss') {
    const boss = type === 'boss'
    const refAtk = 20 * REALM_POWER[zone.realm]
    const refHp = 90 * REALM_POWER[zone.realm]
    out.foeMax = Math.round(refAtk * (boss ? 5.5 : 2.2))
    const foeAtk = refHp * 0.1 * (boss ? 1.4 : 1) * (x.tutorial ? 0.25 : 1) * (1 - FX.ironResist * share(team, 'ironHeart'))
    const atk =
      team.reduce((s, d) => s + attackOf(g, d) * (boss && hasTrait(d, 'heavyHand') ? 1 + FX.heavyBoss : 1), 0) * (x.tutorial ? 1.5 : 1)
    let foe = out.foeMax
    const vary = () => 0.85 + random() * 0.3
    for (let i = 0; i < 40 && foe > 0 && out.hp > 0; i++) {
      const hit = Math.max(1, Math.round(atk * vary()))
      foe = Math.max(0, foe - hit)
      out.turns.push({ side: 'ally', damage: hit, allyHp: out.hp, foeHp: foe })
      if (foe <= 0) break
      const back = Math.max(1, Math.round(foeAtk * vary()))
      out.hp = Math.max(x.tutorial ? 1 : 0, out.hp - back)
      out.turns.push({ side: 'foe', damage: back, allyHp: out.hp, foeHp: foe })
    }
    out.win = foe <= 0
    if (out.win) {
      reward(boss ? 1.5 : 0.5)
      out.cultivation = zone.cultivation * (boss ? 2 : 1)
      if (random() < 0.5) out.items.push(pick(['spiritGrass', 'redIron', 'beastCore'], random()))
      if (boss && !x.tutorial && random() < 0.45 * factor * luck) {
        const maxPrice = [200, 450, 700, 1000][zone.realm]
        out.items.push(pick(ITEMS.filter((i) => i.slot && i.price <= maxPrice && i.price > maxPrice / 6), random()).id)
      }
      if (boss && !x.tutorial && random() < 0.25 * factor * luck) out.items.push(pick(['qiPill', 'foundationPill', 'heartTalisman'], random()))
      // Phần thưởng mở màn cố định: pháp bảo hợp hệ Chưởng môn và một Trúc Cơ Đan
      if (boss && g.isFirstTutorialRun) {
        const element = masterOf(g).element
        out.items.push(ITEMS.find((i) => i.slot === 'weapon' && i.element === element)?.id ?? 'greenwoodSword', 'foundationPill')
      }
    }
  } else if (type === 'fortune') {
    reward(0.6)
    out.items.push(pick(['spiritGrass', 'spiritGrass', 'redIron', 'qiPill'], random()))
  } else if (type === 'trap') {
    out.hp = Math.max(x.tutorial ? 1 : 0, out.hp - Math.round(x.maxHp * 0.18))
    out.win = out.hp > 0
  } else {
    out.hp = Math.min(x.maxHp, out.hp + Math.round(x.maxHp * 0.4 * (1 + FX.sleepyHeal * share(team, 'sleepy'))))
  }
  return out
}

/** Trả về true nếu chuyến đi kết thúc */
export function applyNode(g: GameState, out: NodeOutcome) {
  const x = g.expedition!
  const zone = zoneOf(x.zone)
  x.hp = out.hp
  x.stones += out.stones
  g.stones += out.stones
  x.items.push(...out.items)
  for (const id of out.items) give(g, id)
  for (const d of members(g, x)) addCultivation(g, d, out.cultivation * cultivationFactor(d.realm - zone.realm) * Math.min(1, layerNeed(d.realm, d.layer) / 40))
  x.step += 1
  return !out.win || x.step >= x.map.length
}

/** Kết thúc (thắng, bại hoặc rút lui): thưởng đã nhặt được giữ nguyên */
export function endExpedition(g: GameState, result: 'win' | 'lose' | 'retreat') {
  const x = g.expedition
  if (!x) return
  const hp = result === 'lose' ? 15 : Math.max(15, Math.round((x.hp / x.maxHp) * 100))
  for (const d of members(g, x)) d.hp = hp
  if (x.tutorial && result === 'win') {
    g.claimed.loot = true
    g.isFirstTutorialRun = false
  }
  addLog(g, { key: result === 'win' ? 'log.exploreWin' : result === 'lose' ? 'log.exploreLose' : 'log.retreat', n: x.stones })
  g.expedition = null
}
