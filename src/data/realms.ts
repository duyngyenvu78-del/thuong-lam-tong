export const REALM_KEYS = ['realm.qi', 'realm.foundation', 'realm.core', 'realm.nascent', 'realm.spirit', 'realm.void'] as const
export const MAX_REALM = REALM_KEYS.length - 1
export const MAX_LAYER = 10
const NEED_FACTOR = [1, 2.5, 4.5, 7.5, 12, 18]
export const layerNeed = (realm: number, layer: number) => Math.round(40 * layer * NEED_FACTOR[realm])
export const LIFESPAN = [85, 210, 420, 800, 1500, 3000]
export const REALM_POWER = [1, 2.6, 6, 13, 28, 60]

export interface Zone {
  id: string
  realm: number
  fee: number
  reward: number
  cultivation: number
}

export const ZONES: Zone[] = [
  { id: 'purpleMist', realm: 0, fee: 10, reward: 24, cultivation: 30 },
  { id: 'redCliff', realm: 1, fee: 18, reward: 55, cultivation: 110 },
  { id: 'coldAbyss', realm: 2, fee: 35, reward: 120, cultivation: 260 },
  { id: 'ninthHeaven', realm: 3, fee: 65, reward: 260, cultivation: 600 },
]

/** Điều kiện thăng phẩm: cảnh giới cao nhất, số môn nhân, linh thạch cống nạp */
export const GRADE_RULES: Record<number, { realm: number; members: number; cost: number }> = {
  8: { realm: 1, members: 3, cost: 200 },
  7: { realm: 1, members: 5, cost: 600 },
  6: { realm: 2, members: 6, cost: 1500 },
  5: { realm: 2, members: 7, cost: 3500 },
  4: { realm: 3, members: 8, cost: 8000 },
  3: { realm: 4, members: 10, cost: 20000 },
  2: { realm: 4, members: 12, cost: 45000 },
  1: { realm: 5, members: 14, cost: 100000 },
}
