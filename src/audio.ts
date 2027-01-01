const loop = new Audio('/loop.mp3')
loop.loop = true
let ctx: AudioContext
export const sound = { music: 0.22, sfx: 0.46, vibrate: true }
export function audioState(play = true) {
  loop.volume = sound.music
  if (play && sound.music) loop.play().catch(() => {})
  else loop.pause()
}
export function fx(type = 'tap') {
  if (!ctx) {
    ctx = new AudioContext()
    audioState()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  if (sound.vibrate && ['win', 'upgrade', 'link', 'alarm'].includes(type)) navigator.vibrate?.(18)
  const bank: Record<string, number[]> = {
    tap: [420],
    place: [185, 265],
    link: [355, 620],
    run: [90],
    goods: [540, 715],
    coin: [960, 1250],
    upgrade: [330, 495, 660],
    win: [520, 650, 780, 1040],
    alarm: [260, 180],
    order: [600, 915, 1100],
  }
  if (!sound.sfx) return
  ;(bank[type] || bank.tap).forEach((f, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + i * 0.085
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(f * 1.14, t + 0.07)
    osc.type = 'triangle'
    osc.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(0.17 * sound.sfx, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
    osc.start(t)
    osc.stop(t + 0.23)
  })
}
