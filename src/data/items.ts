import type { Element, ItemCategory } from '../types/game'

export interface ItemDef {
  id: string
  category: ItemCategory
  element: Element | null
  price: number
}

export const ITEMS: ItemDef[] = [
  { id: 'greenwoodSword', category: 'equipment', element: 'wood', price: 160 },
  { id: 'ironSword', category: 'equipment', element: 'metal', price: 90 },
  { id: 'earthRobe', category: 'equipment', element: 'earth', price: 130 },
  { id: 'qiPill', category: 'pill', element: 'water', price: 40 },
  { id: 'foundationPill', category: 'pill', element: null, price: 220 },
  { id: 'azureManual', category: 'technique', element: 'water', price: 180 },
  { id: 'flameManual', category: 'technique', element: 'fire', price: 150 },
  { id: 'spiritGrass', category: 'material', element: 'wood', price: 15 },
  { id: 'redIron', category: 'material', element: 'fire', price: 25 },
]

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
export const ELEMENTS: Element[] = ['metal', 'wood', 'water', 'fire', 'earth']
export const CATEGORIES: ItemCategory[] = ['technique', 'equipment', 'pill', 'material']
