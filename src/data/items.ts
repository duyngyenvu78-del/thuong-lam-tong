import type { Element, ItemCategory, Slot } from '../types/game'

export interface ItemDef {
  id: string
  category: ItemCategory
  element: Element | null
  price: number
  slot?: Slot
  /** Trang bị: chiến lực. Công pháp: % tốc độ tu luyện */
  power?: number
}

const weapon = (id: string, element: Element | null, price: number, power: number): ItemDef => ({ id, category: 'equipment', element, price, slot: 'weapon', power })
const armor = (id: string, element: Element | null, price: number, power: number): ItemDef => ({ id, category: 'equipment', element, price, slot: 'armor', power })
const art = (id: string, element: Element | null, price: number, power: number): ItemDef => ({ id, category: 'technique', element, price, slot: 'technique', power })

export const ITEMS: ItemDef[] = [
  weapon('ironSword', 'metal', 90, 8),
  weapon('greenwoodSword', 'wood', 160, 14),
  weapon('tideBlade', 'water', 420, 34),
  weapon('emberSpear', 'fire', 900, 70),
  armor('earthRobe', 'earth', 130, 10),
  armor('cloudRobe', null, 600, 38),
  art('breathArt', null, 80, 8),
  art('flameManual', 'fire', 150, 12),
  art('azureManual', 'water', 180, 15),
  art('starManual', null, 950, 28),
  { id: 'qiPill', category: 'pill', element: 'water', price: 40 },
  { id: 'foundationPill', category: 'pill', element: null, price: 220 },
  { id: 'heartTalisman', category: 'pill', element: null, price: 180 },
  { id: 'longevityPill', category: 'pill', element: 'wood', price: 320 },
  { id: 'spiritGrass', category: 'material', element: 'wood', price: 15 },
  { id: 'redIron', category: 'material', element: 'fire', price: 25 },
  { id: 'beastCore', category: 'material', element: 'earth', price: 45 },
]

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
export const ELEMENTS: Element[] = ['metal', 'wood', 'water', 'fire', 'earth']
export const CATEGORIES: ItemCategory[] = ['technique', 'equipment', 'pill', 'material']

export interface Recipe {
  item: string
  level: number
  stones: number
  materials: Record<string, number>
}

export const RECIPES: Recipe[] = [
  { item: 'qiPill', level: 1, stones: 15, materials: { spiritGrass: 1 } },
  { item: 'foundationPill', level: 1, stones: 100, materials: { spiritGrass: 3 } },
  { item: 'heartTalisman', level: 2, stones: 80, materials: { redIron: 2 } },
  { item: 'longevityPill', level: 3, stones: 150, materials: { spiritGrass: 4, beastCore: 1 } },
]
