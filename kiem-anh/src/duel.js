// World units are metres, simulation time is seconds. Positive z points at the camera.
export const weapons = [
  { name: 'Katana', trait: 'Cân bằng', skill: 'Lôi trảm', speed: 1, reach: 1.93, power: 1, dash: 2.95 },
  {
    name: 'Song đao',
    trait: 'Tốc độ',
    skill: 'Vũ điệu lốc xoáy',
    speed: 0.78,
    reach: 1.53,
    power: 0.85,
    dash: 1.55,
  },
  {
    name: 'Trường thương',
    trait: 'Tầm xa',
    skill: 'Xuyên vân',
    speed: 1.21,
    reach: 2.52,
    power: 1.16,
    dash: 3.55,
  },
]
export const radius = 5.6,
  cooldown = 10,
  duration = 75
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z)
const angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
function fighter(side, id) {
  return {
    side,
    id,
    x: side ? 2.32 : -2.32,
    z: side ? -0.38 : 0.38,
    face: side ? -Math.PI / 2 : Math.PI / 2,
    hp: 100,
    stamina: 100,
    regen: 0,
    skill: 0,
    guard: false,
    heldGuard: false,
    guardAge: 1,
    parryLock: 0,
    dodge: 0,
    evadeLock: 0,
    stun: 0,
    flash: 0,
    block: 0,
    attack: null,
    buffer: null,
    chain: 0,
    chainTime: 0,
    hits: 0,
    combo: 0,
    vx: 0,
    vz: 0,
    walk: 0,
    stride: 0,
    knockX: 0,
    knockZ: 0,
    down: 0,
  }
}
export function moveFor(f, key) {
  const w = weapons[f.id],
    stage = f.chainTime > 0 ? f.chain % 3 : 0
  const [wind, recovery, damage, cost, dash, extra] = {
    light: [0.18 + stage * 0.032, 0.19 + stage * 0.055, [9, 11, 16][stage], 9, 0.37 + stage * 0.11, 0],
    heavy: [0.41, 0.43, 23, 22, 0.65, 0.21],
    counter: [0.14, 0.27, 21, 0, 0.57, 0.46],
    special: [0.52, 0.54, 32, 0, w.dash, f.id === 1 ? 0.7 : 0.32],
  }[key]
  const rate = key === 'counter' || key === 'special' ? 1 : w.speed
  return {
    key,
    stage: key === 'light' ? stage : 2,
    t: 0,
    wind: wind * rate,
    total: (wind + recovery) * rate,
    damage: Math.round(damage * (key === 'special' ? 1 : w.power)),
    cost,
    dash,
    reach: w.reach + extra,
    spin: key === 'special' && f.id === 1,
    landed: false,
  }
}
function slide(f, x, z) {
  f.x += x
  f.z += z
  const k = Math.max(1, Math.hypot(f.x, f.z) / radius)
  f.x /= k
  f.z /= k
}
export class Duel {
  constructor(id = 0, difficulty = 1, rng = Math.random) {
    this.id = id
    this.difficulty = difficulty
    this.rng = rng
    this.score = [0, 0]
    this.round = 0
    this.reset()
  }
  reset() {
    this.round++
    this.fighters = [fighter(0, this.id), fighter(1, 0)]
    this.events = []
    this.time = duration
    this.over = false
    this.winner = null
    this.ended = false
    this.ai = { wait: 0.7, rest: 0, dir: 1, change: 1, act: '', until: 0 }
  }
  emit(type, f, extra = {}) {
    this.events.push({ type, side: f.side, x: f.x, z: f.z, ...extra })
  }
  command(i, key) {
    const f = this.fighters[i]
    if (this.over || f.stun > 0.16) return
    f.buffer = { key, life: 0.235 }
  }
  cpu(dt) {
    const [p, f] = this.fighters,
      d = dist(p, f),
      a = this.ai,
      l = this.difficulty,
      r = this.rng
    const ux = (p.x - f.x) / (d || 1),
      uz = (p.z - f.z) / (d || 1)
    a.rest -= dt
    a.wait -= dt
    a.change -= dt
    a.until -= dt
    if (a.change <= 0) {
      a.dir = r() < 0.5 ? -1 : 1
      a.change = 0.65 + r() * 1.6
    }
    if (a.until <= 0) a.act = ''
    if (!f.stun && !f.attack && !f.dodge && a.wait <= 0) {
      const danger = p.attack && !p.attack.landed && d < p.attack.reach + p.attack.dash + 0.25
      const react = [0.13, 0.4, 0.67][l]
      a.wait = [0.56, 0.3, 0.18][l] + r() * 0.27
      if (danger && r() < react) {
        if (r() < 0.66) {
          a.act = 'guard'
          a.until = 0.45
        } else {
          a.act = 'retreat'
          a.until = 0.4
          this.command(1, 'dodge')
        }
      } else if (a.rest > 0) {
        a.act = 'circle'
        a.until = 0.48
      } else if (f.stamina < 19) {
        a.act = 'retreat'
        a.until = 0.86
      } else if (!f.skill && d < 4.35 && r() < [0.08, 0.16, 0.31][l]) this.command(1, 'special')
      else if (d < 2.13) {
        const roll = r()
        if (roll < [0.27, 0.19, 0.11][l]) {
          a.act = 'guard'
          a.until = 0.44
        } else if (roll < 0.36) {
          a.act = 'retreat'
          a.until = 0.34
        } else this.command(1, (p.guard && p.guardAge > 0.25) || r() < 0.32 ? 'heavy' : 'light')
      }
    }
    const advance =
      a.act === 'retreat'
        ? -0.9
        : a.act === 'circle'
          ? d < 2.3
            ? -0.42
            : 0.04
          : d > 2
            ? [0.59, 0.76, 0.98][l]
            : d < 1.2
              ? -0.34
              : 0.04
    const lateral = (d > 2.4 ? 0.18 : 0.42) * a.dir
    return { x: ux * advance + uz * lateral, z: uz * advance - ux * lateral, guard: a.act === 'guard' }
  }
  begin(f, g, key) {
    const m = moveFor(f, key)
    f.face = angle(f, g)
    f.guard = false
    f.buffer = null
    f.attack = m
    f.stamina -= m.cost
    f.regen = 0.52
    if (key === 'special') f.skill = cooldown
    f.chain = key === 'light' ? m.stage + 1 : 0
    f.chainTime = m.total + 0.38
    // Leave a readable gap between bursts, with more room on easy.
    if (f.side && key !== 'counter') {
      const level = this.difficulty
      const chain = key === 'light' && m.stage < 2 && this.rng() < [0.09, 0.33, 0.64][level]
      this.ai.rest = chain ? 0 : m.total + [1.15, 0.53, 0.12][level] + this.rng() * 0.28
    }
    this.emit('wind', f, { key })
  }
  stepFighter(f, g, input, dt) {
    for (const k of [
      'skill',
      'regen',
      'parryLock',
      'evadeLock',
      'dodge',
      'stun',
      'flash',
      'block',
      'chainTime',
      'combo',
    ])
      f[k] = Math.max(0, f[k] - dt)
    if (!f.combo) f.hits = 0
    if (f.buffer && (f.buffer.life -= dt) <= 0) f.buffer = null
    const ax = input.x || 0,
      az = input.z || 0,
      n = Math.max(1, Math.hypot(ax, az))
    if (f.attack && f.attack.t >= f.attack.total) f.attack = null
    const free = !f.stun && !f.dodge && !f.attack
    if (!f.attack && !f.dodge) f.face = angle(f, g)
    if (free && f.buffer) {
      const k = f.buffer.key
      if (k === 'dodge' && !f.evadeLock && f.stamina >= 18) {
        const len = Math.hypot(ax, az)
        f.dx = len ? ax / len : -Math.sin(f.face)
        f.dz = len ? az / len : -Math.cos(f.face)
        f.stamina -= 18
        f.regen = 0.55
        f.dodge = 0.34
        f.evadeLock = 0.63
        f.buffer = null
        this.emit('dodge', f)
      } else if (k !== 'dodge' && !(k === 'special' && f.skill) && f.stamina >= moveFor(f, k).cost)
        this.begin(f, g, k)
    }
    const guard = input.guard && free && !f.attack && !f.dodge
    if (input.guard && !f.heldGuard) {
      f.guardAge = f.parryLock ? 1 : 0
      f.parryLock = 0.58
    }
    f.guard = !!guard
    f.heldGuard = !!input.guard
    if (f.heldGuard) f.guardAge += dt
    if (!f.regen && !f.attack && !f.dodge && !f.stun)
      f.stamina = Math.min(100, f.stamina + dt * (f.guard ? 8 : 24))
    const speed = f.attack || f.stun || f.dodge ? 0 : f.guard ? 1.46 : 3.55
    f.vx = (ax / n) * speed
    f.vz = (az / n) * speed
    const moving = Math.hypot(f.vx, f.vz)
    f.walk += moving * dt * 3.8
    f.stride += (moving / 3.55 - f.stride) * Math.min(1, dt * 16)
    slide(f, (f.vx + f.knockX) * dt, (f.vz + f.knockZ) * dt)
    f.knockX *= Math.exp(-dt * 10)
    f.knockZ *= Math.exp(-dt * 10)
    if (f.dodge) slide(f, (f.dx * dt * 10 * f.dodge) / 0.34, (f.dz * dt * 10 * f.dodge) / 0.34)
    const m = f.attack
    if (!m) return
    m.t += dt
    if (m.t < m.wind * 0.46) f.face += wrap(angle(f, g) - f.face) * Math.min(1, dt * 16)
    if (m.t >= m.wind * 0.46 && m.t < m.wind) {
      const step = Math.min((m.dash * dt) / (0.54 * m.wind), Math.max(0, dist(f, g) - 0.96))
      slide(f, Math.sin(f.face) * step, Math.cos(f.face) * step)
    }
  }
  strike(f, g) {
    const m = f.attack
    if (!m || m.landed || m.t < m.wind) return
    m.landed = true
    const key = m.key,
      big = key !== 'light' || m.stage === 2
    this.emit('swing', f, { key })
    if (
      dist(f, g) > m.reach ||
      (!m.spin && Math.abs(wrap(angle(f, g) - f.face)) > (f.id === 2 ? 0.67 : 1.1))
    )
      return
    if (g.dodge > 0.085) {
      this.emit('miss', g)
      return
    }
    if (g.guard && g.guardAge <= 0.2 && key !== 'counter') {
      f.attack = null
      f.stun = 0.52
      f.buffer = null
      f.chainTime = 0
      this.emit('parry', g)
      this.begin(g, f, 'counter')
      return
    }
    let damage = m.damage,
      stun = big ? 0.33 : 0.19,
      force = big ? 9 : 3
    if (g.guard && key !== 'counter') {
      g.stamina = Math.max(0, g.stamina - (key === 'special' ? 55 : key === 'heavy' ? 44 : 16))
      g.regen = 0.62
      if (g.stamina > 0) {
        g.block = 0.2
        damage = Math.floor(damage * (key === 'special' ? 0.38 : 0.12))
        stun = 0
        force = 3
        this.emit('block', g, { damage })
      } else {
        this.emit('break', g)
        stun = 0.85
      }
    }
    if (stun) {
      g.stun = stun
      g.attack = null
      g.guard = false
      g.chainTime = 0
      g.buffer = null
      g.flash = 0.15
      g.combo = 0
      f.hits++
      f.combo = 1.08
      this.emit('hit', g, { damage, big, key, hits: f.hits })
    }
    g.hp = Math.max(0, g.hp - damage)
    const a = angle(f, g)
    g.knockX = Math.sin(a) * force
    g.knockZ = Math.cos(a) * force
  }
  step(dt, input = {}, opponent) {
    if (this.over) return
    this.time = Math.max(0, this.time - dt)
    const [p, e] = this.fighters,
      cpu = opponent ?? this.cpu(dt)
    this.stepFighter(p, e, input, dt)
    this.stepFighter(e, p, cpu, dt)
    const d = dist(p, e)
    if (d < 0.86) {
      const a = angle(p, e),
        x = (Math.sin(a) * (0.86 - d)) / 2,
        z = (Math.cos(a) * (0.86 - d)) / 2
      slide(p, -x, -z)
      slide(e, x, z)
    }
    this.strike(p, e)
    this.strike(e, p)
    if (!p.hp || !e.hp || !this.time) {
      this.winner = p.hp === e.hp ? -1 : p.hp > e.hp ? 0 : 1
      this.over = true
      if (this.winner !== -1) this.score[this.winner]++
      this.ended = this.score.includes(2)
    }
  }
}
