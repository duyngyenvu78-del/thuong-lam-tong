import type { Locale, Settings } from '../types/game'

const BY_COUNTRY: Record<string, Locale> = {
  VN: 'vi', CN: 'zh-CN', TW: 'zh-CN', HK: 'zh-CN', SG: 'zh-CN', MO: 'zh-CN', JP: 'ja', KR: 'ko',
}

const BY_TIMEZONE: Record<string, string> = {
  'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN',
  'Asia/Harbin': 'CN', 'Asia/Urumqi': 'CN', 'Asia/Taipei': 'TW', 'Asia/Hong_Kong': 'HK',
  'Asia/Macau': 'MO', 'Asia/Singapore': 'SG', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR',
}

const localeOfCountry = (country: string): Locale => BY_COUNTRY[country.toUpperCase()] ?? 'en'

async function fetchCountry(): Promise<string | null> {
  try {
    const response = await fetch('/api/geo', { signal: AbortSignal.timeout(1800) })
    if (!response.ok) return null
    const data: { country?: unknown } = await response.json()
    return typeof data.country === 'string' && data.country ? data.country : null
  } catch {
    return null
  }
}

function offlineGuess(): Locale {
  const country = BY_TIMEZONE[Intl.DateTimeFormat().resolvedOptions().timeZone]
  if (country) return localeOfCountry(country)
  for (const language of navigator.languages ?? []) {
    const prefix = language.slice(0, 2).toLowerCase()
    if (prefix === 'zh') return 'zh-CN'
    if (prefix === 'vi' || prefix === 'ja' || prefix === 'ko' || prefix === 'en') return prefix
  }
  return 'en'
}

export async function detectLocale(settings: Settings): Promise<Locale> {
  if (!settings.autoDetectLanguage) return settings.locale
  const country = await fetchCountry()
  return country ? localeOfCountry(country) : offlineGuess()
}
