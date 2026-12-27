import { HeartPulse } from 'lucide-react'
import { useState } from 'react'
import { showRewardedAd } from '../../services/ads'
import { formatNumber, useStore } from '../../store'
import { playSfx } from '../../systems/audio'
import { applyOffline } from '../../systems/tick'
import InkButton from '../common/InkButton'
import Modal from '../common/Modal'
import Scenery from './Scenery'

export default function OfflineScreen({ onClaimed }: { onClaimed: () => void }) {
  const { t, game, update, toast } = useStore()
  const [now] = useState(Date.now)
  const [reward] = useState(() => applyOffline(structuredClone(game!), 1, now))
  const [busy, setBusy] = useState(false)
  const hours = Math.floor(reward.seconds / 3600)
  const minutes = Math.floor((reward.seconds % 3600) / 60)

  const claim = (multiplier: number) => {
    update((g) => applyOffline(g, multiplier, now))
    playSfx('bell')
    onClaimed()
  }
  const doubled = async () => {
    setBusy(true)
    if (await showRewardedAd()) claim(2)
    else {
      setBusy(false)
      toast(t('offline.adFail'))
    }
  }

  return (
    <div className="relative h-full" data-testid="offline">
      <Scenery dim />
      <Modal title={t('offline.title')}>
        <p className="text-center text-sm">{t('offline.away', { h: hours, m: minutes })}</p>
        <div className="my-3 grid grid-cols-2 gap-2 text-center">
          {[['offline.stones', reward.stones], ['offline.cultivation', reward.cultivation]].map(([key, value]) => (
            <div key={key} className="rounded-md border border-gold/60 bg-paper-2 p-2">
              <p className="text-2xl font-bold tabular-nums text-jade">+{formatNumber(value as number)}</p>
              <p className="text-xs text-smoke">{t(key as string)}</p>
            </div>
          ))}
        </div>
        <p className="mb-2 flex items-center justify-center gap-2 text-center text-sm font-bold text-cinnabar">
          <HeartPulse className="size-4 shrink-0" /> {t('offline.lifespan')}
        </p>
        <p className="mb-3 text-center text-xs text-smoke">{t('offline.cap')}</p>
        <div className="grid gap-2">
          <InkButton variant="primary" disabled={busy} onClick={doubled} data-testid="claim-double">
            {t(busy ? 'offline.adLoading' : 'offline.double')}
          </InkButton>
          <InkButton disabled={busy} onClick={() => claim(1)} data-testid="claim">{t('offline.claim')}</InkButton>
        </div>
      </Modal>
    </div>
  )
}
