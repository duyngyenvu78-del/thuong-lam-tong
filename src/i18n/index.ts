import type { Locale, TFunction } from '../types/game'
import en from './locales/en.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import vi from './locales/vi.json'
import zhCN from './locales/zh-CN.json'

export const LOCALES: { id: Locale; code: string; label: string }[] = [
  { id: 'vi', code: 'VI', label: 'Tiếng Việt' },
  { id: 'en', code: 'EN', label: 'English' },
  { id: 'zh-CN', code: '中', label: '中文' },
  { id: 'ja', code: '日', label: '日本語' },
  { id: 'ko', code: '한', label: '한국어' },
]

const tables: Record<Locale, Record<string, string>> = { vi, en, 'zh-CN': zhCN, ja, ko }

export function createT(locale: Locale): TFunction {
  return (key, params) => {
    const raw = tables[locale][key] ?? (en as Record<string, string>)[key] ?? key
    return params ? raw.replace(/\{(\w+)\}/g, (m, name: string) => String(params[name] ?? m)) : raw
  }
}
