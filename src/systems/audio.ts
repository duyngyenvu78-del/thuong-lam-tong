export type Sfx = 'bell' | 'wood' | 'paper' | 'thunder'

let ctx: AudioContext | null = null
let bgmGain: GainNode
let sfxGain: GainNode
let timer: number | undefined
let config = { sound: true, bgm: 0.4, sfx: 0.7 }

function apply() {
  if (!ctx) return
  bgmGain.gain.value = config.sound ? config.bgm * 0.5 : 0
  sfxGain.gain.value = config.sound ? config.sfx : 0
}

function tone(out: GainNode, freq: number, at: number, length: number, peak: number, type: OscillatorType = 'sine') {
  const osc = ctx!.createOscillator()
  const env = ctx!.createGain()
  osc.type = type
  osc.frequency.value = freq
  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(peak, at + 0.02)
  env.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(env).connect(out)
  osc.start(at)
  osc.stop(at + length)
}

function noise(at: number, length: number, type: BiquadFilterType, freq: number, peak: number) {
  const buffer = ctx!.createBuffer(1, Math.ceil(ctx!.sampleRate * length), ctx!.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const src = ctx!.createBufferSource()
  const filter = ctx!.createBiquadFilter()
  const env = ctx!.createGain()
  src.buffer = buffer
  filter.type = type
  filter.frequency.value = freq
  env.gain.value = peak
  src.connect(filter).connect(env).connect(sfxGain)
  src.start(at)
}

// Ngũ cung: Cung Thương Giốc Chủy Vũ
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3]
let note = 2

function playBgm() {
  if (ctx && ctx.state === 'running' && config.sound && config.bgm > 0) {
    note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(Math.random() * 5) - 2))
    const now = ctx.currentTime
    tone(bgmGain, SCALE[note], now, 2.6, 0.25, 'triangle')
    if (Math.random() < 0.3) tone(bgmGain, SCALE[note] / 2, now + 0.1, 3.2, 0.15)
  }
  timer = window.setTimeout(playBgm, 900 + Math.random() * 1100)
}

/** Gọi sau thao tác chạm đầu tiên (chính sách autoplay của trình duyệt) */
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    bgmGain = ctx.createGain()
    sfxGain = ctx.createGain()
    bgmGain.connect(ctx.destination)
    sfxGain.connect(ctx.destination)
    apply()
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume()
  if (timer === undefined) playBgm()
}

export function configureAudio(next: typeof config) {
  config = next
  apply()
}

export function suspendAudio(hidden: boolean) {
  if (ctx) void (hidden ? ctx.suspend() : ctx.resume())
}

export function playSfx(kind: Sfx) {
  if (!ctx || !config.sound) return
  const t = ctx.currentTime
  if (kind === 'bell') [1, 2.76, 5.4].forEach((m, i) => tone(sfxGain, 440 * m, t, 1.8 / (i + 1), 0.25 / (i + 1)))
  else if (kind === 'wood') {
    tone(sfxGain, 190, t, 0.09, 0.4, 'triangle')
    noise(t, 0.05, 'bandpass', 1100, 0.5)
  } else if (kind === 'paper') noise(t, 0.28, 'highpass', 2500, 0.25)
  else {
    noise(t, 1.6, 'lowpass', 380, 1.2)
    noise(t, 0.2, 'highpass', 1800, 0.5)
    noise(t + 0.45, 1.3, 'lowpass', 220, 1)
  }
}
