// Short synthesized effects. Create audio only after the first user gesture.
let ctx, noise
export let enabled = true
export function wake() {
  if (!enabled || !window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
    const a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
}
export function toggle() {
  enabled = !enabled
  if (enabled) {
    wake()
    effect('click')
  }
}
function sound(freq, end, length, vol, hiss = false) {
  const time = ctx.currentTime,
    g = ctx.createGain()
  const src = hiss ? ctx.createBufferSource() : ctx.createOscillator()
  let param
  if (hiss) {
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    src.connect(filter)
    filter.connect(g)
    param = filter.frequency
  } else {
    src.connect(g)
    param = src.frequency
  }
  param.setValueAtTime(freq, time)
  param.exponentialRampToValueAtTime(end, time + length)
  g.gain.setValueAtTime(0, time)
  g.gain.linearRampToValueAtTime(vol, time + 0.009)
  g.gain.exponentialRampToValueAtTime(0.0001, time + length)
  g.connect(ctx.destination)
  src.start()
  src.stop(time + length)
}
export function effect(type, key) {
  if (!ctx || !enabled) return
  if (type === 'hit' || type === 'break' || type === 'start') {
    sound(182, 36, 0.32, 0.26)
    sound(4200, 210, 0.25, 0.37, true)
  } else if (type === 'parry' || type === 'block' || type === 'click') {
    const click = type === 'click'
    sound(6200, 480, 0.1, 0.25, true)
    for (const freq of [1470, 2311, 3524])
      sound(freq, freq * 0.988, click ? 0.105 : type === 'parry' ? 0.72 : 0.29, click ? 0.021 : 0.047)
  } else if (type === 'wind' || type === 'dodge') {
    sound(430, 2500, key === 'special' ? 0.49 : 0.28, 0.24, true)
    if (key === 'special') sound(49, 185, 0.52, 0.22)
  } else if (type === 'swing') sound(3300, 170, 0.23, 0.24, true)
}
