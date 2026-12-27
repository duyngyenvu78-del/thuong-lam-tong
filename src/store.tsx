import { createContext, useContext } from 'react'
import type { GameState, Named, Settings, TFunction } from './types/game'

export interface ConfirmOptions {
  title: string
  body: string
  danger?: boolean
}

export interface Store {
  t: TFunction
  settings: Settings
  setSettings: (patch: Partial<Settings>) => void
  game: GameState | null
  /** Sửa state trên một bản sao rồi lưu; trả về kết quả của hàm sửa */
  update: <R>(fn: (g: GameState) => R) => R | undefined
  replaceGame: (g: GameState | null) => void
  toast: (message: string, action?: { label: string; run: () => void }) => void
  confirm: (options: ConfirmOptions) => Promise<boolean>
  /** Phát sự kiện UI cho máy trạng thái hướng dẫn */
  emit: (event: string) => void
}

export const StoreContext = createContext<Store | null>(null)
export const useStore = () => useContext(StoreContext)!

export const discipleName = (t: TFunction, d: Partial<Named> | undefined) => {
  if (!d) return '?'
  if (d.name) return d.name
  if (d.nameKey) return t(d.nameKey)
  if (d.nameParts) return t('name.format', { s: t(`surname.${d.nameParts[0]}`), g: t(`given.${d.gender}.${d.nameParts[1]}`) })
  return '?'
}

export const formatNumber = (n: number) => {
  const v = Math.floor(n)
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 10_000) return `${(v / 1000).toFixed(1)}k`
  return String(v)
}
