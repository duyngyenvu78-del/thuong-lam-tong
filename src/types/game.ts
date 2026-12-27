export type Locale = 'vi' | 'en' | 'zh-CN' | 'ja' | 'ko'
export type TFunction = (key: string, params?: Record<string, string | number>) => string

export type Screen = 'splash' | 'title' | 'prologue' | 'creation' | 'offline' | 'main'
export type TabId = 'sect' | 'lineage' | 'realm' | 'inventory'
export type Element = 'metal' | 'wood' | 'water' | 'fire' | 'earth'
export type RelicId = 'sword' | 'cauldron' | 'compass'
export type ItemCategory = 'technique' | 'equipment' | 'pill' | 'material'
export type TextSize = 'medium' | 'large'
export type Speed = 0 | 1 | 2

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

export interface Disciple {
  id: string
  /** Tên do người chơi đặt; nếu trống thì dịch theo nameKey */
  name?: string
  nameKey?: string
  isMaster: boolean
  root: 'five' | 'triple' | 'dual'
  element: Element
  age: number
  lifespan: number
  realm: number
  layer: number
  cultivation: number
  training: boolean
  weapon: string | null
  portrait: number
}

export interface LogEntry {
  year: number
  key: string
  who?: string
  item?: string
  n?: number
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
  version: 1
  sectName: string
  grade: number
  relic: RelicId
  stones: number
  arrayLevel: number
  recruitTokens: number
  days: number
  speed: Speed
  disciples: Disciple[]
  inventory: Record<string, number>
  log: LogEntry[]
  exploreReadyAt: number
  isFirstTutorialRun: boolean
  claimed: { loot: boolean; gift: boolean }
  ftue: FtueState
  lastSavedAt: number
}
