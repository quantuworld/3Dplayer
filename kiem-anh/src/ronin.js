import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp } from './duel.js'

const V = (...a) => new T.Vector3(...a),
  Y = V(0, 1, 0),
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos
const black = 0x0b0a11,
  brass = 0xb17a38,
  gold = 0xe4b566,
  silver = 0x9eb6c7
const group = (p, x = 0, y = 0, z = 0) => {
  const o = new T.Group()
  p.add(o)
  o.position.set(x, y, z)
  return o
}
// Bake all the decorations on a rigid bone into one draw call.
function smith(mat) {
  let parts = []
  function add(geo, c, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed()
    geo.deleteAttribute('uv')
    geo.rotateX(rx)
    geo.rotateZ(rz)
    geo.rotateY(ry)
    geo.translate(x, y, z)
    const a = new Float32Array(geo.attributes.position.count * 3),
      color = new T.Color(c)
    for (let i = 0; i < a.length; i += 3) color.toArray(a, i)
    geo.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(geo)
  }
  function forge(parent, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(mergeGeometries(parts), mat)
    m.position.set(x, y, z)
    parent.add(m)
    parts = []
    return m
  }
  function box(c, w, h, d, ...pos) {
    add(new T.BoxGeometry(w, h, d), c, ...pos)
  }
  function ell(c, w, h, d, ...pos) {
    add(new T.SphereGeometry(1, w < 0.03 ? 5 : 12, w < 0.03 ? 4 : 9).scale(w, h, d), c, ...pos)
  }
  function tube(c, b, t, h, x, y, z, depth = 1, n = 14, ...rot) {
    add(new T.CylinderGeometry(t, b, h, n).scale(1, 1, depth), c, x, y, z, ...rot)
  }
  function rod(c, a, b, r, s = r, n = 9) {
    const diff = b.clone().sub(a),
      p = b.clone().lerp(a, 0.5)
    const g = new T.CylinderGeometry(s, r, diff.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, diff.normalize()))
    add(g, c, p.x, p.y, p.z)
  }
  function path(c, r, ...points) {
    for (let i = 1; i < points.length; i++) rod(c, V(...points[i - 1]), V(...points[i]), r, r, 6)
  }
  function surface(c, points) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.computeVertexNormals()
    add(g, c, 0, 0, 0)
  }
  return { add, forge, box, ell, tube, rod, path, surface }
}
function outfit(enemy) {
  const m = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 28,
    specular: 0x27232a,
    flatShading: true,
  })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rim=pow(1.0-abs(dot(normal, normalize(vViewPosition))),3.5);
      outgoingLight+=rim*vec3(0.52,0.25,0.125)*max(0.0,normal.y+0.6);
      if(max(max(vColor.r,vColor.g),vColor.b)>1.1)outgoingLight+=vColor.rgb;
      #include <opaque_fragment>`,
    )
  }
  return m
}
export function ronin(scene, enemy) {
  const mat = outfit(enemy),
    { box, ell, tube, rod, path, forge, surface } = smith(mat)
  const root = group(scene),
    body = group(root),
    head = group(body)
  root.scale.x = enemy ? 1 : -1
  const steel = enemy ? 0x41131c : 0x152337,
    edge = enemy ? 0x982327 : 0x345478,
    cloth = enemy ? 0x210f1d : 0x182436,
    light = enemy ? 0xf42612 : 0x199def,
    sash = enemy ? 0xb60814 : 0x0066af
  const glow = enemy ? new T.Color(2.9, 0.065, 0.008) : new T.Color(0.12, 1.42, 2.5)
  // Cuirass and crossed kimono collar.
  tube(cloth, 0.175, 0.275, 0.44, 0, 0.27, 0, 0.69)
  ell(cloth, 0.315, 0.135, 0.18, 0, 0.49, 0)
  tube(black, 0.201, 0.278, 0.36, 0, 0.29, 0.01, 0.77)
  for (let j = 0; j < 5; j++) {
    const w = 0.228 + j * 0.014,
      h = 0.15 + j * 0.068
    tube(steel, w, w - 0.004, 0.069, 0, h, 0.014, 0.78, 12)
    tube(j === 4 ? brass : edge, w + 0.003, w + 0.002, 0.012, 0, h - 0.028, 0.014, 0.78, 12)
    for (let i of [-1, 1])
      for (let k = 0; k < 2; k++)
        ell(
          k ? brass : sash,
          0.012,
          0.015,
          0.012,
          i * (0.126 + k * 0.033),
          h,
          0.015 + 0.78 * Math.sqrt(w * w - (0.126 + k * 0.033) ** 2),
        )
  }
  for (let i of [-1, 1]) {
    path(edge, 0.038, [i * 0.18, 0.56, 0.112], [0, 0.37, 0.211], [-i * 0.044, 0.312, 0.2])
    path(gold, 0.007, [i * 0.195, 0.552, 0.135], [0, 0.343, 0.228])
  }
  box(brass, 0.084, 0.084, 0.021, 0, 0.33, 0.224, 0, 0, 0.785)
  box(black, 0.063, 0.063, 0.022, 0, 0.33, 0.228, 0, 0, 0.785)
  box(gold, 0.032, 0.032, 0.027, 0, 0.33, 0.229, 0, 0, 0.785)
  tube(black, 0.23, 0.216, 0.146, 0, 0.066, 0, 0.84)
  for (let i = 0; i < 4; i++)
    tube(i === 1 ? brass : sash, 0.235, 0.235, 0.023, 0, 0.018 + i * 0.028, 0, 0.85, 16, 0.06 * sin(i))
  box(brass, 0.106, 0.086, 0.054, 0, 0.063, 0.191)
  box(steel, 0.074, 0.054, 0.061, 0, 0.063, 0.193)
  ell(gold, 0.02, 0.022, 0.01, 0, 0.063, 0.228)
  // Splayed, overlapping tassets.
  for (let i = 0; i < 8; i++) {
    const a = (pi * (i + 0.5)) / 4,
      side = sin(a),
      front = cos(a)
    for (let j = 0; j < 5; j++) {
      const r = 0.251 + 0.029 * j,
        h = -0.025 - 0.066 * j + (front > 0 ? 0.03 : 0),
        w = 0.193 + 0.022 * j
      const plate = (c, dep, dy, height, width = w, offset = 0) =>
        box(c, width, height, dep, side * (r + offset), h + dy, front * (r + offset), -0.43, a)
      plate(j % 2 ? steel : cloth, 0.045, 0, 0.081)
      plate(j === 4 ? brass : edge, 0.05, -0.028, 0.015, w, 0.013)
      for (let k of [-1, 1])
        ell(
          j % 2 ? brass : sash,
          0.011,
          0.015,
          0.011,
          side * (r + 0.026) + front * w * k * 0.29,
          h,
          front * (r + 0.026) - side * w * k * 0.29,
        )
    }
  }
  // Scabbard.
  rod(black, V(0.24, 0.088, 0.25), V(0.32, -0.184, -1.04), 0.045, 0.033)
  for (let t of [0.014, 0.065, 0.14, 0.94, 0.99])
    rod(
      brass,
      V(0.24 + t * 0.08, 0.088 - t * 0.272, 0.25 - t * 1.29),
      V(0.24 + t * 0.08, 0.082 - t * 0.272, 0.22 - t * 1.29),
      0.047,
      0.047,
    )
  tube(black, 0.126, 0.116, 0.25, 0, 0.592, 0)
  for (let j = 0; j < 4; j++)
    tube(
      j === 2 ? light : sash,
      0.22 - 0.012 * j,
      0.217 - 0.014 * j,
      0.069,
      0,
      0.538 + j * 0.037,
      0,
      0.95,
      16,
      0.13 * sin(j),
      0,
      0.093 * cos(j),
    )
  ell(sash, 0.12, 0.089, 0.098, 0, 0.62, -0.18)
  forge(body)
  // Mask, cheek plates and luminous eye slits.
  ell(black, 0.163, 0.213, 0.166, 0, 0.02, 0)
  ell(steel, 0.139, 0.114, 0.133, 0, -0.039, 0.059)
  for (let i of [-1, 1]) {
    box(glow, 0.086, 0.014, 0.024, i * 0.065, 0.032, 0.151, 0, i * 0.39, i * 0.16)
    box(black, 0.11, 0.03, 0.032, i * 0.062, 0.064, 0.151, 0, i * 0.39, i * 0.25)
    box(edge, 0.095, 0.056, 0.045, i * 0.089, -0.015, 0.142, 0.1, i * 0.48, i * 0.42)
    if (enemy) {
      rod(gold, V(i * 0.076, -0.092, 0.16), V(i * 0.09, -0.036, 0.204), 0.017, 0)
      box(brass, 0.04, 0.007, 0.009, i * 0.05, -0.084, 0.184, 0, i * 0.36, i * 0.21)
    }
    path(brass, 0.006, [i * 0.154, 0.095, -0.005], [i * 0.155, -0.049, 0.07], [i * 0.07, -0.14, 0.089])
  }
  tube(steel, 0.046, 0.012, 0.085, 0, 0.009, 0.175, 0.7, 5, -0.3)
  if (enemy) {
    ell(steel, 0.205, 0.21, 0.209, 0, 0.109, -0.034)
    for (let i = 0; i < 4; i++) {
      const r = 0.208 + i * 0.016
      tube(steel, r + 0.015, r - 0.006, 0.071, 0, 0.117 - 0.055 * i, -0.08, 0.81, 18, 0.13)
      tube(
        i === 3 ? gold : edge,
        r + 0.015,
        r + 0.012,
        0.014,
        0,
        0.085 - 0.055 * i,
        -0.08,
        0.81,
        18,
        0.13,
      )
    }
    tube(black, 0.241, 0.215, 0.051, 0, 0.14, 0.001, 0.99, 16, 0.08)
    tube(gold, 0.244, 0.242, 0.011, 0, 0.117, 0.001, 1, 16, 0.08)
    for (let i of [-1, 1]) {
      box(steel, 0.095, 0.14, 0.049, i * 0.173, 0.099, 0.15, -0.27, i * 0.44, i * -0.4)
      ell(brass, 0.024, 0.024, 0.024, i * 0.183, 0.112, 0.174)
      const horn = [
        [0.023, 0.17, 0.227, 0.046],
        [0.119, 0.215, 0.229, 0.042],
        [0.203, 0.29, 0.211, 0.031],
        [0.251, 0.371, 0.179, 0.018],
        [0.285, 0.502, 0.135, 0],
      ]
      for (let k = 1; k < horn.length; k++) {
        const [x, y, z, b] = horn[k - 1],
          [u, v, w, t] = horn[k]
        rod(gold, V(i * x, y, z), V(i * u, v, w), b, t, 10)
      }
    }
    ell(brass, 0.057, 0.071, 0.032, 0, 0.178, 0.242)
    box(sash, 0.044, 0.044, 0.019, 0, 0.178, 0.273, 0, 0, 0.785)
  } else {
    // Ribbed traveller's hat.
    tube(black, 0.394, 0.094, 0.155, 0, 0.175, 0, 1, 48)
    tube(0x332a25, 0.42, 0.078, 0.162, 0, 0.186, 0, 1, 48)
    tube(brass, 0.426, 0.42, 0.009, 0, 0.106, 0, 1, 48)
    for (let i = 0; i < 64; i++) {
      const a = (i * pi) / 32
      rod(
        i % 4 ? 0x63472a : brass,
        V(0.42 * sin(a), 0.111, 0.42 * cos(a)),
        V(0.074 * sin(a), 0.268, 0.074 * cos(a)),
        i % 4 ? 0.002 : 0.005,
        0.002,
        5,
      )
    }
    for (let i = 0; i < 4; i++)
      tube(
        i === 2 ? brass : black,
        0.39 - i * 0.011,
        0.379 - i * 0.011,
        0.006,
        0,
        0.122 + i * 0.0054,
        0,
        1,
        48,
      )
    tube(steel, 0.085, 0.064, 0.042, 0, 0.277, 0)
    tube(brass, 0.073, 0.066, 0.013, 0, 0.295, 0)
    for (let i of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        rod(
          0x15151c,
          V(i * 0.121, 0.079, -j * 0.048),
          V(i * 0.177, -0.198 - j * 0.021, 0.06 - j * 0.086),
          0.046,
          0.003,
        )
    }
  }
  forge(head)
  // Limb geometry is along +Y in bone space, then posed with two-link IK.
  const limbs = []
  for (let s of [-1, 1]) {
    tube(cloth, 0.157, 0.13, 1, 0, 0.5, 0, 1, 12)
    for (let j = 0; j < 4; j++)
      tube(
        j % 2 ? cloth : steel,
        0.175 - j * 0.009,
        0.148 - j * 0.009,
        0.28,
        0,
        0.19 + j * 0.206,
        0,
        1,
        10,
        0.052 * sin(j * 5),
      )
    const thigh = forge(root)
    tube(black, 0.123, 0.071, 1, 0, 0.5, 0)
    tube(steel, 0.139, 0.085, 0.72, 0, 0.44, 0, 1, 10)
    for (let j = 0; j < 6; j++) {
      const r = 0.14 - j * 0.009
      tube(j === 0 || j === 5 ? brass : edge, r, r - 0.004, 0.037, 0, 0.12 + j * 0.123, 0, 1, 10)
    }
    const calf = forge(root)
    ell(steel, 0.138, 0.135, 0.144, 0, 0, 0)
    ell(brass, 0.061, 0.066, 0.027, 0, 0.008, 0.131)
    ell(black, 0.049, 0.052, 0.029, 0, 0.008, 0.135)
    const knee = forge(root)
    ell(black, 0.111, 0.092, 0.186, 0, 0.081, 0.053)
    box(black, 0.187, 0.041, 0.303, 0, 0.035, 0.053)
    tube(steel, 0.11, 0.098, 0.099, 0, 0.137, 0, 1, 10)
    for (let j = 0; j < 3; j++)
      box(j === 0 ? brass : cloth, 0.194, 0.013, 0.043, 0, 0.143 - j * 0.014, 0.077 + j * 0.04, 0.29)
    const foot = forge(root)
    tube(cloth, 0.114, 0.099, 1, 0, 0.5, 0)
    ell(steel, 0.14, 0.4, 0.149, 0, 0.299, 0)
    for (let j = 0; j < 4; j++) {
      const r = 0.17 - j * 0.006
      tube(steel, r, r - 0.017, 0.215, 0, j * 0.141 + 0.08, 0, 1, 10)
      tube(j === 3 ? gold : edge, r + 0.002, r, 0.041, 0, j * 0.141 + 0.169, 0, 1, 10)
      for (let k = 0; k < 6; k++)
        ell(
          j % 2 ? brass : light,
          0.012,
          0.033,
          0.012,
          r * sin((k * pi) / 3),
          0.094 + j * 0.141,
          r * cos((k * pi) / 3),
        )
    }
    const upper = forge(root)
    ell(cloth, 0.103, 0.21, 0.102, 0, 0, 0)
    tube(steel, 0.104, 0.07, 0.88, 0, 0.534, 0)
    for (let j = 0; j < 6; j++)
      tube(
        j % 4 === 1 ? brass : edge,
        0.112 - j * 0.006,
        0.109 - j * 0.006,
        0.05,
        0,
        0.185 + j * 0.14,
        0,
      )
    const lower = forge(root)
    ell(black, 0.083, 0.104, 0.086, 0, 0, 0)
    tube(steel, 0.088, 0.086, 0.074, 0, -0.021, 0)
    const hand = forge(root)
    limbs.push({ s, thigh, calf, knee, foot, upper, lower, hand })
  }
  const weapons = []
  function makeWeapon(id) {
    const spear = id === 2,
      length = [1.29, 0.82, 1.91][id],
      start = spear ? 1.39 : 0.17,
      back = spear ? 1.09 : id === 1 ? 0.17 : 0.361
    tube(black, 0.029, 0.029, start + back, 0, (start - back) / 2, 0)
    for (let j = 0; j < 9; j++) {
      const y = 0.12 - j * 0.048
      if (y < -back) break
      box(j % 2 ? brass : light, 0.032, 0.033, 0.055, 0, y, 0, 0, 0, 0.785)
    }
    tube(brass, 0.033, 0.034, 0.053, 0, -back, 0)
    if (!spear) {
      tube(gold, 0.111, 0.104, 0.022, 0, start, 0, 0.82, 10)
      tube(black, 0.09, 0.086, 0.028, 0, start + 0.005, 0, 0.82, 10)
    } else {
      for (let j of [-0.81, -0.6, 0.29, 0.92, 1.22, 1.29, 1.36]) tube(gold, 0.035, 0.036, 0.035, 0, j, 0)
      for (let j = 0; j < 9; j++)
        rod(
          light,
          V(0, 1.36, 0),
          V(0.106 * sin(j), 1.04 + 0.052 * cos(j * 4), 0.082 * cos(j)),
          0.023,
          0.004,
        )
    }
    tube(brass, 0.046, 0.045, 0.061, 0, start + 0.037, 0, 0.77, 8)
    // Sharpened bevel along a gently curved spine.
    const span = (t) =>
      spear
        ? 0.088 * (t < 0.25 ? 0.35 + 2.6 * t : (1 - t) / 0.75)
        : (0.047 - 0.011 * t) * Math.min(1, (1 - t) * 9)
    function point(t, k, z) {
      return [span(t) * k - (spear ? 0 : 0.092 * t * t), start + t * (length - start), z]
    }
    for (let j = 0; j < 14; j++) {
      const a = j / 14,
        b = (j + 1) / 14
      for (let s of [-1, 1]) {
        function strip(c, u, v, p, q) {
          const A = point(a, u, p * s),
            B = point(a, v, q * s),
            C = point(b, v, q * s),
            D = point(b, u, p * s)
          surface(c, [A, B, C, A, C, D])
        }
        strip(silver, -1, 0, 0, 0.016)
        strip(0xe5eff6, 0, 0.66, 0.016, 0.007)
        strip(glow, 0.66, 1, 0.007, 0)
        strip(glow, -1, -0.88, 0, 0.003)
      }
    }
    return forge(root)
  }
  for (let id of [0, 1, 1, 2]) weapons.push(makeWeapon(id))
  const tails = []
  for (let j = 0; j < 3; j++) {
    const g = new T.PlaneGeometry(1, 1, 20, 1)
    const m = new T.Mesh(
      g,
      new T.MeshPhongMaterial({
        color: j === 1 ? sash : light,
        side: T.DoubleSide,
        flatShading: true,
        specular: 0x232327,
      }),
    )
    m.frustumCulled = false
    root.add(m)
    tails.push(m)
  }
  function bone(o, a, b) {
    o.position.copy(a)
    const v = b.clone().sub(a)
    o.scale.y = v.length()
    o.quaternion.setFromUnitVectors(Y, v.normalize())
  }
  function bend(a, b, pole, len) {
    const v = b.clone().sub(a),
      d = v.length()
    v.normalize()
    pole.addScaledVector(v, -pole.dot(v)).normalize()
    return a
      .clone()
      .lerp(b, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0.002, len * len - d * d * 0.25)))
  }
  function pose(f, time) {
    const { id, attack: m, walk, stride, down } = f
    root.position.set(f.x, 0, f.z)
    root.rotation.y = f.face
    mat.emissive.setRGB(f.flash * 3.1, f.flash * 0.49, f.flash * 0.19)
    const u = m ? m.t / m.wind : 0,
      v = m ? clamp((m.t - m.wind) / (m.total - m.wind)) : 0
    const heavy = m && m.key !== 'light',
      swing = m ? sin(pi * clamp((u - 0.46) / 1.02)) : 0
    const load = m ? sin(pi * 0.5 * clamp(u * 2)) * (1 - clamp((u - 0.57) * 2.4)) : 0
    const follow = m ? sin(Math.PI * clamp((u - 0.7) / 0.55) * 0.5) * (1 - v * v) : 0
    const flip = m && m.stage === 1 ? -1 : 1,
      spin = m?.spin ? 2 * pi * clamp((u - 0.5) / 0.97) : 0
    const block = f.guard ? 1 : 0,
      hit = clamp(f.stun * 5),
      duck = sin((pi * f.dodge) / 0.34),
      breath = sin(time * 2.55 + (enemy ? 2 : 0))
    const h =
      0.958 +
      0.011 * breath -
      0.048 * stride * Math.abs(sin(walk)) -
      0.1 * swing -
      0.063 * block -
      0.24 * duck -
      0.095 * hit -
      0.46 * down
    const twist = 0.25 + flip * (-load * 0.63 + follow * 1.16) + block * 0.21
    body.position.set(0, h, 0.035 + 0.122 * swing - 0.087 * hit)
    body.rotation.set(
      0.14 + 0.017 * breath + 0.19 * swing + 0.31 * duck - 0.34 * hit + 0.54 * down,
      twist + spin,
      0,
      'YXZ',
    )
    head.position.set(0, 0.758, 0.047)
    head.rotation.set(-0.057 + 0.11 * hit - 0.1 * swing + 0.5 * down, -twist * 0.79, 0)
    const apply = (x, y, z) => V(x, y, z).applyQuaternion(body.quaternion).add(body.position)
    const neck = apply(0, 0.63, -0.16)
    for (let j = 0; j < 3; j++) {
      const a = tails[j].geometry.attributes.position
      for (let i = 0; i <= 20; i++) {
        const t = i / 20,
          b = t * (j === 0 ? 1.34 : j === 1 ? 1.11 : 0.81),
          wave = time * 3.3 - 5 * t + j * 0.5
        for (let k = 0; k < 2; k++) {
          const edge = (k - 0.5) * (0.148 - 0.031 * j) * (1 - 0.48 * t) * (i === 20 ? 0.4 : 1)
          a.setXYZ(
            i + k * 21,
            neck.x + t * (0.23 * cos(wave * 0.77) + 0.13 * j) + edge * sin(wave),
            neck.y +
              edge +
              t * (0.128 * sin(wave) + 0.23 * stride + 0.3 * swing - 0.123 * j) -
              0.12 * sin(pi * t),
            neck.z - b + 0.042 * k * t,
          )
        }
      }
      a.needsUpdate = true
      tails[j].geometry.computeVertexNormals()
    }
    const spear = id === 2,
      dual = id === 1
    const angle =
      (spear ? 0.23 : enemy ? 0.84 : 0.52) +
      0.024 * breath +
      load * (heavy ? 1.73 : 1.14) +
      follow * (spear ? -0.2 : -0.89) +
      block * 0.97
    const yaw = flip * (load * 1.67 - follow * 1.28) * (spear ? 0.12 : 1) + spin
    const primary = V(sin(yaw) * cos(angle), sin(angle), cos(yaw) * cos(angle))
    const grip = V(
      0.115 + load * 0.23 * flip - follow * 0.34 * flip + 0.102 * block,
      h + 0.069 + breath * 0.016 + load * 0.51 + 0.22 * block + 0.18 * swing,
      0.511 + 0.336 * swing - 0.32 * load - 0.161 * hit - 0.18 * duck,
    )
    if (spear) {
      grip.x = 0.211
      grip.z -= 0.236
    }
    grip.applyAxisAngle(Y, spin)
    weapons.forEach((w, i) => (w.visible = dual ? i === 1 || i === 2 : spear ? i === 3 : i === 0))
    const localX = ((f.vx * cos(f.face) - f.vz * sin(f.face)) * root.scale.x) / 3.55,
      localZ = (f.vz * cos(f.face) + f.vx * sin(f.face)) / 3.55
    for (const { s, thigh, calf, knee, foot, upper, lower, hand } of limbs) {
      const step = s * sin(walk),
        up = Math.max(0, s * cos(walk)) * stride
      const ankle = V(
        s * 0.238 + step * localX * 0.25,
        0.117 + 0.165 * up,
        -s * (0.395 + 0.117 * swing) + step * localZ * 0.29,
      )
      if (s === 1) ankle.z -= 0.18 * down
      foot.position.copy(ankle)
      foot.position.y -= 0.117
      foot.rotation.y = s === 1 ? 0.74 : -0.21
      const hip = V(s * 0.151, h, 0),
        joint = bend(hip, ankle, V(s * 0.62, 0, 1), 0.502)
      bone(thigh, hip, joint)
      bone(calf, joint, ankle)
      knee.position.copy(joint)
      knee.rotation.y = s * 0.49
      const arm = apply(s * 0.276, 0.472, 0.014)
      let fist = grip.clone(),
        dir = primary.clone()
      if (dual) {
        const off = m && m.stage === 1 ? 1 : -1
        if (s === off && !m?.spin) {
          fist = V(s * 0.305, h + 0.32 + 0.1 * load, 0.48 - 0.24 * follow)
          dir = V(s * 0.03, 0.87, 0.52).normalize()
        } else if (m?.spin) {
          fist = V(s * 0.73, h + 0.29, 0.19).applyAxisAngle(Y, spin)
          dir = V(s, 0.09, 0.12).normalize().applyAxisAngle(Y, spin)
        } else fist.x += s * 0.13
      } else if (s < 0) {
        fist.addScaledVector(dir, spear ? 0.458 : -0.179)
        fist.x -= 0.076
      }
      const elbow = bend(arm, fist, V(s * 0.94, -1, -0.69), 0.367)
      bone(upper, arm, elbow)
      bone(lower, elbow, fist)
      hand.position.copy(fist)
      if (s > 0 || dual) {
        const w = weapons[dual ? (s > 0 ? 1 : 2) : spear ? 3 : 0]
        w.position.copy(fist)
        w.quaternion.setFromUnitVectors(Y, dir)
        w.rotateY(pi / 2)
      }
    }
  }
  return { pose, root }
}
