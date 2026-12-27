/** Quảng cáo trả thưởng. Bản web dùng mock có hộp xác nhận — thay bằng SDK thật sau này. */
export type AdPlacement = 'offline-double' | 'recruit-refresh'

export interface RewardedAds {
  isAvailable(placement: AdPlacement): boolean
  showRewarded(placement: AdPlacement, confirm: () => Promise<boolean>): Promise<boolean>
}

export const ads: RewardedAds = {
  isAvailable: () => true,
  async showRewarded(_placement, confirm) {
    if (!(await confirm())) return false
    await new Promise((resolve) => setTimeout(resolve, 600))
    return true
  },
}
