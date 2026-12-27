import './style.css'
import { stage } from './stage.js'
import { Duel, weapons, clamp } from './duel.js'
import { icon, art } from './icons.js'
import * as audio from './audio.js'
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
let scene
try {
  scene = stage($('#arena'))
} catch (e) {
  $('#fallback').hidden = false
  throw e
}
const menu = $('#menu'),
  modal = $('#modal'),
  hud = $('#hud'),
  notice = $('#notice')
const levels = ['Dễ', 'Thường', 'Khó']
let selected = 0,
  difficulty = 1,
  duel = new Duel(),
  phase = 'menu',
  panel = null,
  clock = 0,
  hitStop = 0
for (const el of all('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
$('#weapons').innerHTML = weapons
  .map(
    (w, i) =>
      `<button title="${w.skill} (${i + 1})" aria-pressed="${!i}" data-weapon="${i}" class="weapon">${art(i)}<span><b>${w.name}</b><small>${w.trait}</small></span></button>`,
  )
  .join('')
function select(id) {
  selected = (id + 3) % 3
  duel.fighters[0].id = selected
  all('.weapon').forEach((w, i) => w.setAttribute('aria-pressed', selected === i))
  audio.effect('click')
}
const playerEls = all('.player')
for (const [i, o] of playerEls.entries()) {
  o.innerHTML = `<div class="name">${i ? 'Xích Quỷ' : 'Lam Ảnh'}<small></small><div class="marks"><i></i><i></i></div></div>
  <div class="health"><div></div></div><div class="stamina"><div></div></div><div class="meta"><b></b><span></span></div>`
}
const inputs = [
  ['KeyJ', 'light', 'Đánh nhẹ', 'Nhẹ'],
  ['KeyK', 'heavy', 'Đánh nặng', 'Nặng'],
  ['KeyL', 'guard', 'Đỡ', 'Đỡ'],
  ['Space', 'dodge', 'Né', 'Né'],
  ['KeyI', 'special', 'Tuyệt kỹ', 'Tuyệt kỹ'],
]
const label = (k) => (k === 'Space' ? 'Space' : k.slice(3))
$('#actions').innerHTML =
  '<span><kbd>W A S D</kbd> Di chuyển</span>' +
  inputs.map(([k, _, name]) => `<span><kbd>${label(k)}</kbd>${name}</span>`).join('')
$('#pad').innerHTML = [4, 3, 2, 1, 0]
  .map((i) => `<button data-key="${inputs[i][1]}">${inputs[i][3]}</button>`)
  .join('')
function setText(e, s) {
  if (e.textContent !== String(s)) e.textContent = s
}
function sync() {
  setText($('#clock b'), Math.ceil(duel.time))
  setText($('#clock span'), 'Hiệp ' + duel.round)
  duel.fighters.forEach((f, i) => {
    const o = playerEls[i],
      w = weapons[f.id]
    o.querySelector('.health div').style.width = f.hp + '%'
    o.querySelector('.stamina div').style.width = f.stamina + '%'
    o.querySelectorAll('.marks i').forEach((mark, j) => mark.classList.toggle('won', j < duel.score[i]))
    setText(o.querySelector('.name small'), i ? 'Máy · ' + levels[difficulty] : w.name)
    setText(o.querySelector('.meta b'), w.skill)
    setText(o.querySelector('.meta span'), f.skill ? Math.ceil(f.skill) + 's' : 'Sẵn sàng')
  })
}
const keys = new Set(),
  held = new Set(),
  stick = $('#stick'),
  knob = stick.firstElementChild
let stickId = null,
  joyX = 0,
  joyZ = 0,
  tapGuard = 0
function release() {
  keys.clear()
  held.clear()
  tapGuard = 0
  stickId = null
  joyX = joyZ = 0
  knob.style.transform = ''
  for (const b of all('#pad button')) b.classList.remove('held')
}
function movement() {
  tapGuard = Math.max(0, tapGuard - step)
  return {
    x: joyX + keys.has('KeyD') - keys.has('KeyA'),
    z: joyZ + keys.has('KeyS') - keys.has('KeyW'),
    guard: tapGuard > 0 || keys.has('KeyL') || held.has('guard'),
  }
}
function command(key) {
  if (phase !== 'fight' || panel) return
  if (key === 'guard') {
    tapGuard = 0.155
    return
  }
  duel.command(0, key)
}
function popup(f, txt, color, y = 2.1) {
  const [u, v] = scene.position(f, y),
    o = document.createElement('div')
  o.className = 'popup'
  o.style.cssText = `left:${clamp(u, 11, 89)}%;top:${clamp(v, 25, 79)}%;color:${color}`
  o.textContent = txt
  hud.append(o)
  o.onanimationend = () => o.remove()
}
function events() {
  for (const e of duel.events) {
    const f = duel.fighters[e.side]
    scene.event(e, f)
    audio.effect(e.type, e.key)
    if (e.type === 'parry') hitStop = 0.08
    if (e.type === 'hit') {
      hitStop = e.big ? 0.067 : 0.035
      popup(f, '−' + e.damage, e.side ? 'white' : '#ff7959', 1.8)
      if (e.hits > 1) popup(duel.fighters[1 - e.side], e.hits + ' HIT', '#ffd36c')
    }
    if (e.type === 'wind' && e.key === 'special')
      popup(f, weapons[f.id].skill, e.side ? '#ff9276' : '#91edff')
    const title = { parry: 'Phản đòn!', block: 'Đỡ', break: 'Vỡ thủ!', miss: 'Né!' }[e.type]
    if (title) popup(f, title, '#ffe09b', 2.46)
  }
  duel.events.length = 0
}
function change(next) {
  phase = next
  clock = 0
  hitStop = 0
  acc = 0
  release()
  scene.clear()
  const home = phase === 'menu'
  menu.hidden = $('header').hidden = $('#difficulty').hidden = !home
  hud.hidden = home
  document.body.classList.toggle('play', !home)
  for (const p of all('.popup')) p.remove()
  if (next === 'intro') {
    notice.textContent = 'Hiệp ' + duel.round
    sync()
    audio.effect('start')
  }
}
function start() {
  close()
  duel = new Duel(selected, difficulty)
  change('intro')
}
function home() {
  close()
  duel = new Duel(selected, difficulty)
  change('menu')
}
function close() {
  panel = null
  modal.hidden = true
  release()
}
function show(type) {
  panel = type
  release()
  modal.hidden = false
  let title = '',
    desc = '',
    buttons = []
  const paused = phase !== 'menu'
  if (type === 'help') {
    title = 'Điều khiển'
    desc =
      `<div class="row">Di chuyển 360°<kbd>W A S D</kbd></div>` +
      inputs
        .map(
          ([k, key, name]) =>
            `<div class="row">${key === 'guard' ? 'Giữ để đỡ · Bấm đúng lúc để phản' : key === 'light' ? 'Đánh nhẹ · Bấm 3 lần nối combo' : key === 'special' ? weapons[selected].skill + ' · Hồi sau 10 giây' : name}<kbd>${label(k)}</kbd></div>`,
        )
        .join('') +
      `
    <div class="row">Tạm dừng<kbd>Esc</kbd></div>
    <p><strong>Bạn là Lam Ảnh, khăn xanh.</strong> Nhân vật tự xoay về đối thủ. Hạ đối thủ hoặc còn nhiều máu hơn khi hết giờ. Thắng 2 hiệp để thắng trận.</p>
    <p>Vạch vàng là thể lực. Đỡ trong 0,2 giây trước khi trúng đòn để tự phản công. Né kèm hướng di chuyển, hoặc né lùi khi đứng yên.</p>
    <p>Trên màn hình cảm ứng, kéo cần trái và chạm các nút bên phải. Nên xoay ngang để thấy rõ đấu trường.</p>`
    buttons = [[paused ? 'pause' : 'close', 'Đã hiểu']]
  } else if (type === 'pause') {
    title = 'Tạm dừng'
    buttons = [
      ['close', 'Tiếp tục'],
      ['help', 'Điều khiển'],
      ['sound', 'Âm thanh · ' + (audio.enabled ? 'Bật' : 'Tắt')],
      ['restart', 'Đấu lại'],
      ['home', 'Chọn vũ khí'],
    ]
  } else {
    title = duel.winner === -1 ? 'Hòa' : duel.winner === 0 ? 'Chiến thắng' : 'Thất bại'
    desc = `Lam Ảnh &nbsp; <strong>${duel.score.join(' − ')}</strong> &nbsp; Xích Quỷ`
    buttons = [
      ['restart', 'Đấu lại'],
      ['home', 'Chọn vũ khí'],
    ]
  }
  $('#title').textContent = title
  $('#content').innerHTML = desc
  $('#exit').hidden = type === 'result'
  $('#options').innerHTML = buttons
    .map(([act, name]) => `<button data-act="${act}">${name}</button>`)
    .join('')
  $('#options button').focus({ preventScroll: true })
}
function dismiss() {
  if (panel === 'help' && phase !== 'menu') show('pause')
  else if (panel !== 'result') close()
}
function togglePause() {
  if (panel) dismiss()
  else if (phase !== 'menu') show('pause')
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || b.dataset.key || (panel && !modal.contains(b))) return
  audio.wake()
  b.blur()
  if (b.dataset.weapon !== undefined) {
    select(+b.dataset.weapon)
    return
  }
  const act = b.dataset.act
  if (act !== 'sound') audio.effect('click')
  switch (act) {
    case 'restart':
    case 'start':
      start()
      break
    case 'home':
      home()
      break
    case 'easier':
    case 'harder':
      difficulty = (difficulty + (act === 'easier' ? 2 : 1)) % 3
      setText($('#difficulty span'), levels[difficulty])
      break
    case 'sound':
      audio.toggle()
      $('[data-icon=sound]').innerHTML = icon(audio.enabled ? 'sound' : 'mute')
      $('[data-act=sound]').setAttribute('aria-pressed', audio.enabled)
      if (panel) show('pause')
      break
    case 'full':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => {
        $('[data-act=full]').hidden = true
      })
      break
    case 'close':
      dismiss()
      break
    case 'help':
    case 'pause':
      show(act)
      break
  }
})
if (!document.fullscreenEnabled) $('[data-act=full]').hidden = true
document.addEventListener('fullscreenchange', () => {
  $('[data-icon=full]').innerHTML = icon(document.fullscreenElement ? 'exit' : 'full')
})
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  const k = e.code
  if (['Space', 'ArrowLeft', 'ArrowRight'].includes(k) && e.target.tagName !== 'BUTTON')
    e.preventDefault()
  if (e.repeat) return
  audio.wake()
  if (k === 'Escape' || k === 'KeyP') {
    togglePause()
    return
  }
  if (panel) return
  if (k === 'KeyH') {
    show('help')
    return
  }
  if (phase === 'menu') {
    if (k === 'ArrowLeft' || k === 'ArrowRight') select(selected + (k === 'ArrowLeft' ? -1 : 1))
    if (/^Digit[123]$/.test(k)) select(+k.slice(-1) - 1)
    if (k === 'Enter' && e.target.tagName !== 'BUTTON') start()
  } else {
    keys.add(k)
    const input = inputs.find(([code]) => code === k)
    if (input) command(input[1])
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('resize', () => {
  if (panel) scene.draw(duel.fighters, 0, phase === 'menu')
})
window.addEventListener('blur', () => {
  release()
  if (phase !== 'menu' && !panel) show('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase !== 'menu' && !panel) show('pause')
})
function stickMove(e) {
  if (e.pointerId !== stickId) return
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    z = e.clientY - r.y - r.height / 2
  const max = r.width * 0.38,
    len = Math.max(max, Math.hypot(x, z))
  joyX = x / len
  joyZ = z / len
  knob.style.transform = `translate(${max * joyX}px,${max * joyZ}px)`
}
stick.onpointerdown = (e) => {
  stickId = e.pointerId
  stick.setPointerCapture(e.pointerId)
  stickMove(e)
}
stick.onpointermove = stickMove
stick.onlostpointercapture = (e) => {
  if (e.pointerId === stickId) {
    stickId = null
    joyX = joyZ = 0
    knob.style.transform = ''
  }
}
for (const b of all('#pad button')) {
  const key = b.dataset.key
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    held.add(key)
    b.classList.add('held')
    command(key)
  }
  b.onlostpointercapture = () => {
    held.delete(key)
    b.classList.remove('held')
  }
}
document.oncontextmenu = (e) => e.preventDefault()
let last = performance.now(),
  acc = 0
const step = 1 / 120
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (!panel) {
    // Freeze a few frames at impact, while continuing to accept buffered input.
    if (hitStop > 0 && phase === 'fight') {
      hitStop -= dt
      requestAnimationFrame(frame)
      return
    }
    clock += dt
    if (phase === 'intro') {
      notice.textContent = clock < 1.06 ? 'Hiệp ' + duel.round : 'Giao đấu!'
      if (clock > 1.54) {
        phase = 'fight'
        clock = 0
        notice.textContent = ''
      }
    } else if (phase === 'fight') {
      acc += dt
      while (acc >= step && !duel.over) {
        duel.step(step, movement())
        acc -= step
      }
      sync()
      events()
      if (duel.over) {
        phase = 'round'
        clock = 0
        acc = 0
        notice.textContent = duel.winner === -1 ? 'Hòa' : duel.winner === 0 ? 'Thắng hiệp' : 'Thua hiệp'
      }
    } else if (phase === 'round') {
      for (const [i, f] of duel.fighters.entries()) {
        f.flash = 0
        f.attack = null
        f.stride = 0
        f.stun = 0
        f.guard = false
        f.dodge = 0
        if (duel.winner === 1 - i) f.down = clamp(clock * 2.5)
      }
      if (clock > 1.82) {
        if (duel.ended) {
          notice.textContent = ''
          show('result')
        } else {
          duel.reset()
          change('intro')
        }
      }
    }
    scene.draw(duel.fighters, dt, phase === 'menu')
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
