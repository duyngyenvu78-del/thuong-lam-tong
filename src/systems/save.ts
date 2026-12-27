import { LEGACY_KEY, SAVE_KEY, SETTINGS_KEY } from '../data/config'
import { ITEM_BY_ID } from '../data/items'
import { MAX_REALM, ZONES } from '../data/realms'
import { RELICS } from '../data/story'
import { BAD_TRAITS, FOUNDER_TRAITS, FX, GOOD_TRAITS, rollTraits, SHRINE_SLOTS } from '../data/traits'
import type { GameState, RelicId, Settings } from '../types/game'

export const DEFAULT_SETTINGS: Settings = {
  locale: 'en',
  autoDetectLanguage: true,
  sound: true,
  bgm: 0.4,
  sfx: 0.7,
  autoPause: true,
  confirmSpend: true,
  batterySaver: false,
  textSize: 'medium',
}

const read = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: vẫn chơi tiếp trong phiên */
  }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const isStr = (v: unknown) => typeof v === 'string' && v.length <= 60
const isItem = (v: unknown) => typeof v === 'string' && Object.hasOwn(ITEM_BY_ID, v)
const oneOf = (v: unknown, list: readonly unknown[]) => list.includes(v)
const isList = (v: unknown, check: (x: unknown) => boolean, max = 200) => Array.isArray(v) && v.length <= max && v.every(check)
const ELEMENTS = ['metal', 'wood', 'water', 'fire', 'earth']
const ROOTS = ['five', 'four', 'triple', 'dual', 'heaven']
const RANKS = ['master', 'elder', 'core', 'inner', 'outer']
const isGoodTrait = (v: unknown) => oneOf(v, GOOD_TRAITS)
const isTraitPair = (v: unknown) => Array.isArray(v) && v.length === 2 && isGoodTrait(v[0]) && (oneOf(v[1], BAD_TRAITS) || isGoodTrait(v[1]))
const NODES = ['beast', 'fortune', 'trap', 'spring', 'boss']

const isNamed = (d: unknown) =>
  isObj(d) &&
  (d.name === undefined || isStr(d.name)) &&
  (d.nameKey === undefined || isStr(d.nameKey)) &&
  (d.nameParts === undefined || (Array.isArray(d.nameParts) && d.nameParts.length === 2 && d.nameParts.every(isNum))) &&
  oneOf(d.gender, ['m', 'f'])

const isRecruitable = (d: unknown) =>
  isNamed(d) && isObj(d) && isStr(d.id) && isTraitPair(d.traits) && oneOf(d.root, ROOTS) && oneOf(d.element, ELEMENTS) && [d.age, d.lifespan, d.portrait].every(isNum)

const isDisciple = (d: unknown) =>
  isRecruitable(d) &&
  isObj(d) &&
  typeof d.isMaster === 'boolean' &&
  typeof d.training === 'boolean' &&
  typeof d.fallen === 'boolean' &&
  oneOf(d.rank, RANKS) &&
  oneOf(d.topRank, RANKS) &&
  isNum(d.trials) &&
  oneOf(d.workAssignment, [null, 'farm', 'mine', 'shop']) &&
  (d.inherited === null || (isObj(d.inherited) && isGoodTrait(d.inherited.trait) && isNamed(d.inherited.from))) &&
  [d.cultivation, d.hp].every(isNum) &&
  Number.isInteger(d.realm) && isNum(d.realm) && (d.realm as number) <= MAX_REALM &&
  isNum(d.layer) && (d.layer as number) >= 1 && (d.layer as number) <= 10 &&
  (d.parentId === null || isStr(d.parentId)) &&
  [d.weapon, d.armor, d.technique].every((v) => v === null || isItem(v))

const isExpedition = (x: unknown) =>
  x === null ||
  (isObj(x) &&
    ZONES.some((z) => z.id === x.zone) &&
    isList(x.team, isStr, 6) &&
    isList(x.map, (row) => isList(row, (n) => oneOf(n, NODES), 2) && (row as unknown[]).length > 0, 6) &&
    (x.map as unknown[]).length === 6 &&
    isNum(x.step) && (x.step as number) < 6 &&
    [x.hp, x.maxHp, x.stones].every(isNum) &&
    typeof x.tutorial === 'boolean' &&
    isList(x.items, isItem))

const isAncestor = (a: unknown) =>
  isNamed(a) &&
  isObj(a) &&
  isStr(a.id) &&
  oneOf(a.cause, ['age', 'tribulation']) &&
  oneOf(a.rank, RANKS) &&
  [a.year, a.realm, a.layer, a.generation, a.trials, a.age, a.lifespan, a.portrait].every(isNum) &&
  (a.realm as number) <= MAX_REALM &&
  isList(a.traits, isGoodTrait, 2) &&
  (a.traits as unknown[]).length > 0

/** Mệnh Cách cho tu sĩ từ save cũ: ổn định theo id, người khai tông giữ bộ cố định */
function oldTraits(d: Obj) {
  const id = String(d.id)
  if (Object.hasOwn(FOUNDER_TRAITS, id)) return FOUNDER_TRAITS[id]
  let hash = 7
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) % 9973
  const [good, bad] = rollTraits((hash % 101) / 101, (hash % 97) / 97)
  // Không biến người đang là ngoại môn thành Kiêu Ngạo
  return [good, bad === 'proud' && d.rank === 'outer' ? 'greedy' : bad]
}

/** Version 2 (Phần B) → 3: Mệnh Cách, phân việc, Từ Đường */
function toV3(raw: Obj): Obj {
  if (!Array.isArray(raw.disciples) || !Array.isArray(raw.candidates) || !Array.isArray(raw.deceased)) return raw
  const { deceased, ...rest } = raw
  return {
    ...rest,
    version: 3,
    shrineSlotIds: [],
    workBuffer: { spiritGrass: 0, redIron: 0, sale: 0 },
    junk: [],
    // Người đã mất ở bản cũ được lập linh vị, giữ nguyên thông tin đã có
    ancestors: (deceased as unknown[]).map((d, i) =>
      isObj(d)
        ? { ...d, id: `old${i}`, layer: 1, rank: 'inner', generation: 2, trials: d.realm, age: 0, lifespan: 0, portrait: 4 + i, traits: [GOOD_TRAITS[i % GOOD_TRAITS.length]] }
        : d,
    ),
    candidates: (raw.candidates as unknown[]).map((c) => (isObj(c) ? { ...c, traits: oldTraits(c) } : c)),
    disciples: (raw.disciples as unknown[]).map((d) => {
      if (!isObj(d)) return d
      const traits = oldTraits(d)
      const lifespan = traits[0] === 'longevity' && typeof d.lifespan === 'number' ? Math.round(d.lifespan * (1 + FX.longevity)) : d.lifespan
      return { ...d, traits, lifespan, inherited: null, workAssignment: null, trials: d.realm, topRank: d.rank }
    }),
  }
}

export function migrate(raw: unknown): unknown {
  const v2 = fromV1(raw)
  return isObj(v2) && v2.version === 2 ? toV3(v2) : v2
}

/** Save Phần A (version 1) → 2 */
function fromV1(raw: unknown): unknown {
  if (!isObj(raw) || raw.version !== 1 || !Array.isArray(raw.disciples)) return raw
  const { exploreReadyAt: _, ...rest } = raw
  return {
    ...rest,
    version: 2,
    heirloom: null,
    legacy: 0,
    alchemyLevel: 0,
    libraryLevel: 0,
    candidates: [],
    refreshAt: 0,
    nextId: 1,
    deceased: [],
    expedition: null,
    ending: null,
    endless: false,
    log: Array.isArray(raw.log) ? raw.log.map((e) => (isObj(e) ? { year: e.year, key: e.key, item: e.item, n: e.n } : e)) : raw.log,
    disciples: raw.disciples.map((d) => {
      if (!isObj(d)) return d
      const robe = d.weapon === 'earthRobe'
      return {
        ...d,
        gender: d.id === 'to' ? 'f' : 'm',
        rank: d.isMaster ? 'master' : 'inner',
        parentId: d.isMaster ? null : 'master',
        weapon: robe ? null : d.weapon,
        armor: robe ? 'earthRobe' : null,
        technique: null,
        hp: 100,
        fallen: false,
      }
    }),
  }
}

export function isValidGame(g: unknown): g is GameState {
  if (!isObj(g) || g.version !== 3) return false
  const { ftue, claimed, inventory, disciples } = g
  return (
    isStr(g.sectName) &&
    oneOf(g.relic, RELICS) &&
    (g.heirloom === null || oneOf(g.heirloom, RELICS)) &&
    [g.legacy, g.stones, g.arrayLevel, g.alchemyLevel, g.libraryLevel, g.recruitTokens, g.days, g.refreshAt, g.nextId, g.lastSavedAt].every(isNum) &&
    Number.isInteger(g.grade) && (g.grade as number) >= 1 && (g.grade as number) <= 9 &&
    oneOf(g.speed, [0, 1, 2]) &&
    oneOf(g.ending, [null, 'victory', 'crisis', 'fallen', 'extinct']) &&
    typeof g.endless === 'boolean' &&
    typeof g.isFirstTutorialRun === 'boolean' &&
    isList(disciples, isDisciple, 40) &&
    (disciples as Obj[]).filter((d) => d.isMaster).length === 1 &&
    isList(g.candidates, isRecruitable, 10) &&
    isList(g.ancestors, isAncestor) &&
    isList(g.shrineSlotIds, isStr, SHRINE_SLOTS) &&
    isObj(g.workBuffer) && [g.workBuffer.spiritGrass, g.workBuffer.redIron, g.workBuffer.sale].every(isNum) &&
    isList(g.junk, isItem) &&
    isObj(inventory) &&
    Object.entries(inventory).every(([k, v]) => isItem(k) && isNum(v)) &&
    isList(g.log, (e) => isObj(e) && isStr(e.key) && isNum(e.year) && (e.who === undefined || isNamed(e.who)) && (e.item === undefined || isItem(e.item))) &&
    isExpedition(g.expedition) &&
    isObj(claimed) && typeof claimed.loot === 'boolean' && typeof claimed.gift === 'boolean' &&
    isObj(ftue) && oneOf(ftue.step, [1, 2, 3, 4, 5, 6]) && isNum(ftue.sub) && typeof ftue.completed === 'boolean'
  )
}

export function loadGame(): GameState | null {
  const data = migrate(read(SAVE_KEY))
  return isValidGame(data) ? data : null
}
export const saveGame = (g: GameState) => write(SAVE_KEY, g)
export const clearGame = () => localStorage.removeItem(SAVE_KEY)

export interface Legacy {
  points: number
  heirloom: RelicId | null
}
export function loadLegacy(): Legacy {
  const data = read(LEGACY_KEY)
  return isObj(data) && isNum(data.points) && (data.heirloom === null || oneOf(data.heirloom, RELICS)) ? (data as unknown as Legacy) : { points: 0, heirloom: null }
}
export const saveLegacy = (l: Legacy) => write(LEGACY_KEY, l)
export const clearLegacy = () => localStorage.removeItem(LEGACY_KEY)

export function loadSettings(): Settings {
  const data = read(SETTINGS_KEY)
  const out: Obj = { ...DEFAULT_SETTINGS }
  if (isObj(data)) for (const key of Object.keys(out)) if (typeof data[key] === typeof out[key]) out[key] = data[key]
  if (!['vi', 'en', 'zh-CN', 'ja', 'ko'].includes(out.locale as string)) out.locale = 'en'
  return out as unknown as Settings
}
export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s)

export const exportSave = (g: GameState) => JSON.stringify({ app: 'thuong-lam-tong', game: g }, null, 2)

export function parseImport(text: string): GameState | null {
  try {
    const data: unknown = JSON.parse(text)
    if (!isObj(data) || data.app !== 'thuong-lam-tong') return null
    const game = migrate(data.game)
    return isValidGame(game) ? game : null
  } catch {
    return null
  }
}
