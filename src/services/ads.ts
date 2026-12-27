/** Mock quảng cáo trả thưởng — thay bằng SDK thật sau này */
export function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve) => setTimeout(() => resolve(true), 900))
}
