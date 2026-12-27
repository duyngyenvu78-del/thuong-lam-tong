import type { GoodTrait, TraitId } from '../data/traits'

export type { GoodTrait, TraitId }
export type Locale = 'vi' | 'en' | 'zh-CN' | 'ja' | 'ko'
export type TFunction = (key: string, params?: Record<string, string | number>) => string

export type Screen = 'splash' | 'title' | 'prologue' | 'creation' | 'offline' | 'main'
export type TabId = 'sect' | 'lineage' | 'realm' | 'inventory'
export type Element = 'metal' | 'wood' | 'water' | 'fire' | 'earth'
export type RelicId = 'sword' | 'cauldron' | 'compass'
export type ItemCategory = 'technique' | 'equipment' | 'pill' | 'material'
export type Slot = 'weapon' | 'armor' | 'technique'
export type TextSize = 'medium' | 'large'
export type Speed = 0 | 1 | 2
export type Root = 'five' | 'four' | 'triple' | 'dual' | 'heaven'
export type Rank = 'master' | 'elder' | 'core' | 'inner' | 'outer'
export type Job = 'farm' | 'mine' | 'shop'
export type Gender = 'm' | 'f'
export type BuildingId = 'array' | 'alchemy' | 'library'
export type Ending = 'victory' | 'crisis' | 'fallen' | 'extinct'
export type NodeType = 'beast' | 'fortune' | 'trap' | 'spring' | 'boss'

export interface Settings {
  locale: Locale
  autoDetectLanguage: boolean
  sound: boolean
  bgm: number
  sfx: number
  autoPause: boolean
  confirmSpend: boolean
  batterySaver: boolean
  textSize: TextSize
}

/** Ba cách đặt tên: tự nhập, khóa dịch (khai tông), hoặc họ + tên sinh ngẫu nhiên */
export interface Named {
  name?: string
  nameKey?: string
  nameParts?: [number, number]
  gender: Gender
}

export interface Disciple extends Named {
  id: string
  isMaster: boolean
  rank: Rank
  root: Root
  element: Element
  age: number
  lifespan: number
  realm: number
  layer: number
  cultivation: number
  training: boolean
  weapon: string | null
  armor: string | null
  technique: string | null
  portrait: number
  /** Sư phụ trên cây sư đồ */
  parentId: string | null
  /** Thể trạng 0–100 */
  hp: number
  /** Chưởng môn đã tọa hóa, chờ chọn người kế vị */
  fallen: boolean
  /** [Mệnh tốt, Mệnh tật] */
  traits: [GoodTrait, TraitId]
  /** Mệnh tốt thứ hai nhận qua Sư Đồ Truyền Ấn */
  inherited: { trait: GoodTrait; from: Named } | null
  workAssignment: Job | null
  /** Số lần vượt thiên kiếp */
  trials: number
  topRank: Rank
}

export interface Candidate extends Named {
  id: string
  root: Root
  element: Element
  age: number
  lifespan: number
  portrait: number
  traits: [GoodTrait, TraitId]
}

/** Linh vị Tổ sư trong Từ Đường */
export interface Ancestor extends Named {
  id: string
  year: number
  cause: 'age' | 'tribulation'
  realm: number
  layer: number
  rank: Rank
  generation: number
  trials: number
  age: number
  lifespan: number
  portrait: number
  traits: GoodTrait[]
}

export interface LogEntry {
  year: number
  key: string
  who?: Named
  item?: string
  n?: number
}

export interface Expedition {
  zone: string
  team: string[]
  /** Tầng đang đứng, 0–5; mỗi tầng có 1 hoặc 2 nút */
  step: number
  map: NodeType[][]
  hp: number
  maxHp: number
  tutorial: boolean
  stones: number
  items: string[]
}

export type FtueStepId = 1 | 2 | 3 | 4 | 5 | 6

export interface FtueState {
  step: FtueStepId
  sub: number
  completed: boolean
}

export interface FtueSubstep {
  target: string | null
  textKey: string
  /** Sự kiện UI để sang bước kế; 'next' = nút xác nhận trong hộp thoại */
  advanceOn: string
}

export interface FtueStep {
  id: FtueStepId
  titleKey: string
  substeps: FtueSubstep[]
}

export interface GameState {
  version: 3
  sectName: string
  grade: number
  relic: RelicId
  heirloom: RelicId | null
  legacy: number
  stones: number
  arrayLevel: number
  alchemyLevel: number
  libraryLevel: number
  recruitTokens: number
  days: number
  speed: Speed
  disciples: Disciple[]
  candidates: Candidate[]
  refreshAt: number
  nextId: number
  ancestors: Ancestor[]
  shrineSlotIds: string[]
  /** Phần lẻ sản lượng chưa đủ một đơn vị */
  workBuffer: { spiritGrass: number; redIron: number; sale: number }
  /** Vật phẩm đánh dấu cho Thương Lầu tự bán */
  junk: string[]
  inventory: Record<string, number>
  log: LogEntry[]
  expedition: Expedition | null
  ending: Ending | null
  endless: boolean
  isFirstTutorialRun: boolean
  claimed: { loot: boolean; gift: boolean }
  ftue: FtueState
  lastSavedAt: number
}
