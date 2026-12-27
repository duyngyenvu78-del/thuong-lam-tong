/** Mệnh Cách: mỗi tu sĩ 1 mệnh lợi + 1 mệnh tật. Con số ở đây là nguồn duy nhất cho hiệu ứng. */
export const GOOD_TRAITS = ['ironHeart', 'pillSage', 'merchant', 'lucky', 'swordHeart', 'longevity', 'keen', 'honest'] as const
export const BAD_TRAITS = ['sleepy', 'proud', 'heavyHand', 'greedy', 'restless', 'frail'] as const
export type GoodTrait = (typeof GOOD_TRAITS)[number]
export type TraitId = GoodTrait | (typeof BAD_TRAITS)[number]

export const FX = {
  ironResist: 0.1,
  ironTrial: 0.08,
  pillSage: 0.25,
  merchantDiscount: 0.12,
  lucky: 0.2,
  sword: 0.12,
  longevity: 0.25,
  keen: 0.15,
  honest: 0.2,
  sleepySlow: 0.1,
  sleepyHeal: 0.3,
  heavyPill: 0.15,
  heavyBoss: 0.15,
  greedy: 0.2,
  restless: 0.05,
  frail: 0.1,
}

export const FOUNDER_TRAITS: Record<string, [GoodTrait, TraitId]> = {
  master: ['ironHeart', 'heavyHand'],
  tran: ['honest', 'sleepy'],
  to: ['pillSage', 'frail'],
}

export const isGood = (id: TraitId): id is GoodTrait => (GOOD_TRAITS as readonly string[]).includes(id)

export function rollTraits(a = Math.random(), b = Math.random()): [GoodTrait, TraitId] {
  return [GOOD_TRAITS[Math.floor(a * GOOD_TRAITS.length)], BAD_TRAITS[Math.floor(b * BAD_TRAITS.length)]]
}

/** Hào quang khi đưa linh vị lên Hương Hỏa Đài, tùy Mệnh tốt của Tổ sư */
export type AuraKind = 'trial' | 'damage' | 'cultivation' | 'income'
export const AURA_OF: Record<GoodTrait, AuraKind> = {
  ironHeart: 'trial',
  longevity: 'trial',
  swordHeart: 'damage',
  lucky: 'damage',
  keen: 'cultivation',
  pillSage: 'cultivation',
  merchant: 'income',
  honest: 'income',
}
/** [phần trăm gốc, thêm theo mỗi đại cảnh giới] */
export const AURA_VALUE: Record<AuraKind, [number, number]> = { trial: [3, 2], damage: [5, 3], cultivation: [4, 2], income: [4, 2] }
export const SHRINE_SLOTS = 3
