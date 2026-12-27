import { DAYS_PER_SECOND, DAYS_PER_YEAR, OFFLINE_CAP_SECONDS } from '../data/config'
import { layerNeed, MAX_LAYER } from '../data/realms'
import type { Disciple, GameState } from '../types/game'

export function economy(g: GameState) {
  const bonus = g.relic === 'compass' ? 1.15 : 1
  const income = (1.2 + g.arrayLevel) * bonus
  const expense = g.disciples.length * 0.25 + g.arrayLevel * 0.1
  return { income, expense, net: income - expense }
}

export function cultivationRate(g: GameState, d: Disciple) {
  const root = d.root === 'dual' ? 1.3 : d.root === 'triple' ? 1 : 0.8
  return root * (1 + g.arrayLevel * 0.2) * (d.training ? 1.5 : 1) * (g.relic === 'cauldron' ? 1.15 : 1)
}

/** Cộng tu vi, tự lên tầng; dừng ở tầng 10 chờ độ kiếp */
export function addCultivation(d: Disciple, amount: number) {
  d.cultivation += amount
  while (d.layer < MAX_LAYER && d.cultivation >= layerNeed(d.realm, d.layer)) {
    d.cultivation -= layerNeed(d.realm, d.layer)
    d.layer += 1
  }
  if (d.layer >= MAX_LAYER) d.cultivation = Math.min(d.cultivation, layerNeed(d.realm, MAX_LAYER))
}

export const isReadyForTribulation = (d: Disciple) =>
  d.realm === 0 && d.layer >= MAX_LAYER && d.cultivation >= layerNeed(d.realm, MAX_LAYER)

/** Một nhịp online (sửa trực tiếp trên bản sao) */
export function tick(g: GameState, seconds: number) {
  g.stones = Math.max(0, g.stones + economy(g).net * seconds)
  g.days += DAYS_PER_SECOND * seconds
  for (const d of g.disciples) {
    d.age += (DAYS_PER_SECOND * seconds) / DAYS_PER_YEAR
    addCultivation(d, cultivationRate(g, d) * seconds)
  }
}

const progress = (d: Disciple) => {
  let total = d.cultivation
  for (let layer = 1; layer < d.layer; layer++) total += layerNeed(d.realm, layer)
  return total
}

/** Thu hoạch bế quan: không cộng tuổi, không trôi lịch. Trả về phần thực nhận. */
export function applyOffline(g: GameState, multiplier: number, now = Date.now()) {
  const seconds = Math.min(OFFLINE_CAP_SECONDS, Math.max(0, (now - g.lastSavedAt) / 1000))
  const stones = Math.floor(Math.max(0, economy(g).net) * seconds) * multiplier
  let cultivation = 0
  for (const d of g.disciples) {
    const before = progress(d)
    addCultivation(d, cultivationRate(g, d) * seconds * multiplier)
    cultivation += progress(d) - before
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
