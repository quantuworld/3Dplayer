import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Duel, dist, moveFor, radius } from '../src/duel.js'
function setup(id = 0, d = 1.28) {
  const duel = new Duel(id)
  const [p, e] = duel.fighters
  p.z = e.z = 0
  p.x = -d / 2
  e.x = d / 2
  const run = (time, input = {}, other = {}) => {
    for (let i = 0; i < Math.round(time * 120); i++) duel.step(1 / 120, input, other)
  }
  return { duel, p, e, run }
}
test('diagonal movement is normalized and the arena has a circular boundary', () => {
  const { run, p, e } = setup()
  const init = { ...p }
  run(0.5, { x: -1, z: 1 })
  assert.ok(Math.abs(dist(init, p) - 1.775) < 1e-6)
  run(4, { x: -1, z: 1 }, { x: 1, z: -1 })
  for (const f of [p, e]) assert.ok(Math.abs(Math.hypot(f.x, f.z) - radius) < 0.0001)
})
test('moving around the enemy changes facing and never locks to a lane', () => {
  const { p, e, run } = setup()
  run(0.55, { z: -1 })
  run(0.8, { x: 1 })
  assert.ok(p.x > e.x && p.z < e.z)
  assert.ok(p.face < 0)
})
test('each weapon trades timing and reach for power', () => {
  const [katana, dual, spear] = [0, 1, 2].map((id) => moveFor(setup(id).p, 'light'))
  assert.ok(spear.reach > katana.reach && katana.reach > dual.reach)
  assert.ok(spear.damage > katana.damage && katana.damage > dual.damage)
  assert.ok(dual.total < katana.total && katana.total < spear.total)
  for (let id = 0; id < 3; id++) {
    const { duel, run, e } = setup(id, 2.7)
    duel.command(0, 'light')
    run(0.5)
    assert.equal(e.hp < 100, id === 2)
  }
})
test('buffered lights connect as 3 hits with a finisher, then expire', () => {
  const { duel, p, e, run } = setup()
  duel.command(0, 'light')
  run(0.27)
  duel.command(0, 'light')
  run(0.43)
  duel.command(0, 'light')
  run(0.61)
  assert.equal(e.hp, 64)
  assert.equal(p.hits, 3)
  assert.equal(p.stamina, 73)
  run(1.3)
  assert.equal(p.hits, 0)
  assert.equal(p.chainTime, 0)
})
test('parry cancels an attack and automatically ripostes', () => {
  const { duel, p, e, run } = setup()
  duel.command(1, 'heavy')
  run(0.29)
  run(0.44, { guard: true })
  assert.equal(p.hp, 100)
  assert.equal(e.hp, 79)
  assert.ok(duel.events.some((x) => x.type === 'parry'))
})
test('early guard absorbs damage until stamina breaks', () => {
  const { duel, p, run } = setup()
  for (let i = 0; i < 3; i++) {
    duel.command(1, 'heavy')
    run(0.88, { guard: true })
    if (i === 0) {
      assert.equal(p.hp, 98)
      assert.equal(p.stamina, 56)
    }
  }
  assert.ok(p.hp < 85 && p.stun > 0)
  assert.ok(duel.events.some((x) => x.type === 'break'))
})
test('dodge grants a window of invulnerability and has a cost', () => {
  const { duel, p, run } = setup()
  duel.command(1, 'light')
  run(0.085)
  duel.command(0, 'dodge')
  run(0.2, { z: 1 })
  assert.ok(p.z > 1)
  assert.equal(p.hp, 100)
  assert.equal(p.stamina, 82)
  assert.ok(duel.events.some((x) => x.type === 'miss'))
})
test('a missed heavy leaves an opening and cannot be cancelled into another attack', () => {
  const { duel, p, run, e } = setup(0, 4.1)
  duel.command(0, 'heavy')
  run(0.42)
  duel.command(0, 'light')
  run(0.4)
  assert.equal(p.attack.key, 'heavy')
  assert.equal(e.hp, 100)
  assert.equal(p.buffer, null)
})
test('special hits once per cast, then locks for 10s', () => {
  for (let i = 0; i < 3; i++) {
    const { duel, p, e, run } = setup(i, 3.2)
    duel.command(0, 'special')
    run(1.2)
    duel.command(0, 'special')
    run(1.2)
    assert.equal(e.hp, 68)
    assert.ok(p.skill > 7)
    run(8)
    assert.equal(p.skill, 0)
  }
})
test('no stamina prevents dodging and attacking until recovery', () => {
  const { duel, p, run } = setup()
  p.stamina = 0
  duel.command(0, 'dodge')
  run(0.1)
  assert.equal(p.dodge, 0)
  duel.command(0, 'heavy')
  run(0.3)
  assert.equal(p.attack, null)
  run(4)
  assert.equal(p.stamina, 100)
})
test('match ends after two wins, draws do not award points, timer compares HP', () => {
  const { duel, p, run } = setup()
  duel.time = 0.01
  run(0.05)
  assert.equal(duel.winner, -1)
  assert.deepEqual(duel.score, [0, 0])
  duel.reset()
  duel.fighters[1].hp = 1
  duel.time = 0.01
  run(0.05)
  assert.deepEqual(duel.score, [1, 0])
  assert.equal(duel.ended, false)
  duel.reset()
  duel.fighters[1].hp = 0
  run(0.3)
  assert.ok(duel.ended)
  assert.deepEqual(duel.score, [2, 0])
})
test('seeded CPU bouts finish, all resources and positions stay valid', () => {
  let seed = 3456
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 24; i++) {
    const d = new Duel(i % 3, Math.floor(i / 3) % 3, rng)
    for (let j = 0; j < 9100 && !d.over; j++) {
      if (j % 57 === 0) d.command(0, ['special', 'heavy', 'light', 'dodge'][Math.floor(rng() * 4)])
      d.step(1 / 120, { x: Math.cos(j * 0.016), z: Math.sin(j * 0.016), guard: j % 63 < 20 })
      for (const f of d.fighters) {
        assert.ok(f.hp >= 0 && f.hp <= 100)
        assert.ok(f.stamina >= 0 && f.stamina <= 100)
        assert.ok(Math.hypot(f.x, f.z) <= radius + 0.0001)
      }
    }
    assert.ok(d.over)
  }
})
test('holding guard through attack recovery does not create a fresh parry window', () => {
  const { duel, p, run } = setup()
  duel.command(0, 'heavy')
  run(0.95, { guard: true })
  duel.command(1, 'light')
  run(0.26, { guard: true })
  assert.equal(p.hp, 99)
  assert.ok(duel.events.some((e) => e.type === 'block'))
})
