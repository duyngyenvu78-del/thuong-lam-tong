import { SAVE_KEY, SETTINGS_KEY } from '../data/config'
import { ITEM_BY_ID } from '../data/items'
import { RELICS } from '../data/story'
import type { GameState, Settings } from '../types/game'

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
const ELEMENTS = ['metal', 'wood', 'water', 'fire', 'earth']

const isDisciple = (d: unknown) =>
  isObj(d) &&
  isStr(d.id) &&
  (d.name === undefined || isStr(d.name)) &&
  (d.nameKey === undefined || isStr(d.nameKey)) &&
  typeof d.isMaster === 'boolean' &&
  typeof d.training === 'boolean' &&
  ['five', 'triple', 'dual'].includes(d.root as string) &&
  ELEMENTS.includes(d.element as string) &&
  [d.age, d.lifespan, d.cultivation, d.portrait].every(isNum) &&
  (d.realm === 0 || d.realm === 1) &&
  isNum(d.layer) && (d.layer as number) >= 1 && (d.layer as number) <= 10 &&
  (d.weapon === null || isItem(d.weapon))

export function isValidGame(g: unknown): g is GameState {
  if (!isObj(g) || g.version !== 1) return false
  const { ftue, claimed, inventory, disciples, log } = g
  return (
    isStr(g.sectName) &&
    RELICS.includes(g.relic as GameState['relic']) &&
    [g.grade, g.stones, g.arrayLevel, g.recruitTokens, g.days, g.exploreReadyAt, g.lastSavedAt].every(isNum) &&
    [0, 1, 2].includes(g.speed as number) &&
    typeof g.isFirstTutorialRun === 'boolean' &&
    Array.isArray(disciples) &&
    disciples.every(isDisciple) &&
    disciples.filter((d: Obj) => d.isMaster && d.id === 'master').length === 1 &&
    isObj(inventory) &&
    Object.entries(inventory).every(([k, v]) => isItem(k) && isNum(v)) &&
    Array.isArray(log) &&
    log.every((e) => isObj(e) && isStr(e.key) && isNum(e.year)) &&
    isObj(claimed) && typeof claimed.loot === 'boolean' && typeof claimed.gift === 'boolean' &&
    isObj(ftue) && [1, 2, 3, 4, 5, 6].includes(ftue.step as number) && isNum(ftue.sub) && typeof ftue.completed === 'boolean'
  )
}

export function loadGame(): GameState | null {
  const data = read(SAVE_KEY)
  return isValidGame(data) ? data : null
}
export const saveGame = (g: GameState) => write(SAVE_KEY, g)
export const clearGame = () => localStorage.removeItem(SAVE_KEY)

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
    return isObj(data) && data.app === 'thuong-lam-tong' && isValidGame(data.game) ? data.game : null
  } catch {
    return null
  }
}
