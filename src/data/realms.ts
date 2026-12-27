export const REALM_KEYS = ['realm.qi', 'realm.foundation'] as const
export const MAX_LAYER = 10
export const layerNeed = (realm: number, layer: number) => 40 * layer * (realm * 3 + 1)

export interface Zone {
  id: string
  realm: number
  reward: number
  locked: boolean
}

export const ZONES: Zone[] = [
  { id: 'purpleMist', realm: 0, reward: 30, locked: false },
  { id: 'coldPool', realm: 1, reward: 90, locked: true },
  { id: 'fireRidge', realm: 2, reward: 240, locked: true },
]
