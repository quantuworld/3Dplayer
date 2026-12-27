import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import valley from '../assets/valley.png'
import { ronin } from './ronin.js'
import { clamp } from './duel.js'
const pi = Math.PI,
  rand = Math.random,
  sin = Math.sin,
  cos = Math.cos
const V = (...p) => new T.Vector3(...p)
function floor(scene) {
  const base = Reflector.ReflectorShader
  const shader = {
    ...base,
    vertexShader:
      'varying vec3 wPos;\n' +
      base.vertexShader.replace(
        'void main() {',
        'void main() { wPos=(modelMatrix*vec4(position,1.)).xyz;',
      ),
    fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec4 vUv;
    varying vec3 wPos;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 uv){
      vec2 q=floor(uv),w=fract(uv);w=w*w*(3.-2.*w);
      return mix(mix(hash(q),hash(q+vec2(1.,0.)),w.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),w.x),w.y);
    }
    void main(){
      vec2 p=wPos.xz;
      vec2 tile=p*vec2(.66,.9)+vec2(.5,.5);
      tile.x+=mod(floor(tile.y),2.)*.5;
      vec2 cell=fract(tile);
      vec2 border=min(cell,1.-cell);
      float fine=noise(p*144.);
      float cracks=min(border.x,border.y)+fine*.006;
      float joint=smoothstep(.004,.01,cracks);
      float rock=noise(p*3.2)*.4+noise(p*13.)*.27+noise(p*39.)*.18+fine*.15;
      float wet=smoothstep(.29,.72,rock);
      vec2 uv=vUv.xy/vUv.w+vec2(fine-.5,rock-.5)*vec2(.025,.24)*(.24+wet);
      vec3 reflection=texture2D(tDiffuse,uv).rgb*.4;
      for(int i=1;i<4;i++){
        vec2 d=vec2(.001,.005)*float(i)*(wet+.12);
        reflection+=.1*(texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb);
      }
      vec3 stone=vec3(.027,.032,.047)*(.46+hash(floor(tile))*.56+rock*.33);
      vec3 col=stone+reflection*(.68-.44*wet);
      col*=.17+.83*joint;
      col+=smoothstep(.007,.011,cracks)*(1.-smoothstep(.011,.018,cracks))*.038;
      float r=length(p);
      float line=min(abs(r-5.85),abs(r-5.96));
      float seal=1.-smoothstep(.012,.025,line);
      col=mix(col,vec3(.57,.29,.09),seal*.69*joint);
      col*=1.-.64*smoothstep(5.94,6.6,r);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  }
  const o = new Reflector(new T.PlaneGeometry(90, 90), {
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
    shader,
  })
  o.rotation.x = -pi / 2
  scene.add(o)
  return o
}
function halo() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    fill = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  fill.addColorStop(0, 'white')
  fill.addColorStop(0.42, 'rgba(255,255,255,.51)')
  fill.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
function leaves(scene) {
  const geo = new T.ShapeGeometry(
    new T.Shape(
      [
        [-0.04, -0.7],
        [0, -0.2],
        [-0.7, -0.3],
        [-0.5, 0],
        [-0.84, 0.42],
        [-0.32, 0.34],
        [-0.43, 0.7],
        [-0.17, 0.59],
        [0.04, 1],
        [0.21, 0.55],
        [0.46, 0.71],
        [0.39, 0.28],
        [0.94, 0.31],
        [0.55, -0.06],
        [0.64, -0.29],
        [0.066, -0.2],
        [0, -0.72],
      ].map((p) => new T.Vector2(...p)),
    ),
  )
  const n = 360,
    mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }), n)
  mesh.frustumCulled = false
  scene.add(mesh)
  const obj = new T.Object3D(),
    entries = []
  for (let i = 0; i < n; i++) {
    const x = rand() * 16 - 8,
      z = rand() * 13 - 8,
      air = i < 54,
      s = 0.025 + rand() * 0.066
    mesh.setColorAt(
      i,
      new T.Color([0xf8500e, 0x7a1710, 0xd7230c, 0x971310, 0x540c0a][i % 5]).multiplyScalar(
        air ? 1 : 0.29 + rand() * 0.47,
      ),
    )
    if (air) {
      entries.push({ x, z, s, y: rand() * 7 })
      continue
    }
    obj.scale.setScalar(s)
    obj.position.set(x, 0.007, z)
    obj.rotation.set(-pi / 2, 0, i * 311)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
  }
  return (time) => {
    entries.forEach(({ x, y, z, s }, i) => {
      obj.scale.setScalar(s * 0.79)
      obj.position.set(
        ((x + time * 0.75 + sin(i + time) + 24) % 16) - 8,
        7 - ((y + time * (s * 6 + 0.31)) % 7),
        z + 0.48 * sin(time + i),
      )
      obj.rotation.set(time + i * 7, 2.14 * time + i, time * 2.4 + i * 0.5)
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
}
function effects(scene, tex) {
  const pool = [],
    arcs = []
  const geo = new T.OctahedronGeometry(0.021)
  for (let i = 0; i < 96; i++) {
    const m = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
    )
    scene.add(m)
    m.visible = false
    pool.push(m)
  }
  const glows = [0x41d5ff, 0xff3e11].map((color) => {
    const g = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(g)
    return g
  })
  const circle = new T.RingGeometry(0.94, 1, 60),
    arc = new T.RingGeometry(0.899, 1, 42, 1, -2.87, 2.6)
  for (let i = 0; i < 12; i++) {
    const m = new T.Mesh(
      circle,
      new T.MeshBasicMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(m)
    m.visible = false
    arcs.push(m)
  }
  let next = 0,
    ring = 0
  function burst(e, f) {
    const { type, side, x, z, key } = e
    if (type === 'swing' || type === 'dodge') {
      const m = arcs[ring++ % arcs.length],
        special = key === 'special'
      m.visible = true
      m.position.set(x, type === 'dodge' ? 0.035 : 1, z)
      m.rotation.set(-pi / 2 + (type === 'dodge' ? 0 : 0.38), f.face, 0, 'YXZ')
      m.material.color.set(side ? 0xff4820 : 0x38dfff)
      m.userData = {
        t: 0,
        duration: special ? 0.39 : 0.215,
        size: type === 'dodge' ? 0.71 : f.attack?.reach || 1.7,
        full: type === 'dodge' || f.attack?.spin,
      }
      if (special)
        for (let j = 0; j < 2; j++) {
          const extra = arcs[ring++ % arcs.length]
          extra.visible = true
          extra.position.copy(m.position)
          extra.rotation.copy(m.rotation)
          extra.rotation.x += j ? -0.72 : 0.27
          extra.material.color.copy(m.material.color)
          extra.userData = { ...m.userData, size: m.userData.size * (j ? 0.9 : 1.07) }
        }
    }
    if (!['parry', 'hit', 'block', 'dodge', 'break'].includes(type)) return
    for (let i = 0; i < (e.big || type === 'parry' ? 37 : 18); i++) {
      const p = pool[next++ % pool.length]
      p.visible = true
      p.position.set(x, type === 'dodge' ? 0.15 : 1.2, z)
      p.material.color.set(
        type === 'parry' ? 0x89ffff : type === 'dodge' ? 0xbacccc : i % 2 ? 0xffcf4a : 0xff4513,
      )
      const v = V(rand() - 0.5, rand() - 0.38, rand() - 0.5).multiplyScalar(4 + rand() * 7)
      p.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().normalize())
      p.scale.set(0.72, rand() * 6 + 1, 0.72)
      p.userData = { life: rand() * 0.33 + 0.16, v }
    }
  }
  function animate(dt, fs) {
    glows.forEach((g, i) => {
      const f = fs[i],
        a = f.attack
      g.position.set(f.x + sin(f.face) * 0.38, 1.25, f.z + cos(f.face) * 0.38 + 0.26)
      g.visible = !!(a && !a.landed && a.key !== 'light') || f.block > 0
      g.scale.setScalar(a?.key === 'special' ? 2.6 : 1.14)
      g.material.opacity = f.block ? 0.76 : a?.t / a?.wind || 0
      g.material.color.set(f.block ? 0xefffff : i ? 0xff4818 : 0x27ceff)
    })
    for (const p of pool)
      if (p.visible) {
        const a = p.userData
        a.life -= dt
        p.position.addScaledVector(a.v, dt)
        a.v.y -= dt * 10
        p.material.opacity = clamp(a.life * 4)
        if (a.life <= 0) p.visible = false
      }
    for (const m of arcs)
      if (m.visible) {
        const a = m.userData
        a.t += dt
        const t = clamp(a.t / a.duration)
        m.scale.setScalar(a.size * (0.45 + 0.55 * Math.sqrt(t)))
        m.material.opacity = 1 - t
        m.visible = t < 1
        m.geometry = a.full ? circle : arc
      }
  }
  return {
    animate,
    burst,
    clear() {
      for (const m of [...arcs, ...pool, ...glows]) m.visible = false
    },
  }
}
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.06, 100)
  scene.background = new T.Color(0x2b1922)
  const sky = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: new T.TextureLoader().load(valley) }),
  )
  sky.material.map.colorSpace = T.SRGBColorSpace
  scene.add(sky)
  const mirror = floor(scene)
  sky.layers.enable(1)
  const tex = halo(),
    actors = [ronin(scene, false), ronin(scene, true)]
  const shadows = actors.map((a, i) => {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.8, 1.19),
      new T.MeshBasicMaterial({
        transparent: true,
        map: tex,
        color: 0x020007,
        opacity: 0.98,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -pi / 2
    scene.add(shadow)
    const ring = new T.Mesh(
      new T.RingGeometry(0.667, 0.692, 64),
      new T.MeshBasicMaterial({
        color: i ? 0xff422e : 0x1ee8ff,
        transparent: true,
        opacity: 0.79,
        side: T.DoubleSide,
      }),
    )
    ring.rotation.x = -pi / 2
    scene.add(ring)
    return { shadow, ring }
  })
  scene.add(new T.HemisphereLight(0xfff3f0, 0x8794bf, 1.5))
  function sun(color, intensity, x, y, z) {
    const d = new T.DirectionalLight(color, intensity)
    d.position.set(x, y, z)
    scene.add(d)
  }
  sun(0xffbb78, 3.8, 1, 2, -4)
  sun(0xc2e5ff, 1.72, -4, 4, 3)
  sun(0xffc099, 1.32, 4, 1, 2)
  const drift = leaves(scene),
    fx = effects(scene, tex)
  let lowPower = false,
    slowFrames = 0,
    aspect = 1,
    viewH = 1,
    time = 0,
    blend = 0,
    shake = 0,
    focus = V(0, 0.74, 0),
    distance = 7
  function resize() {
    aspect = canvas.clientWidth / canvas.clientHeight
    viewH = canvas.clientHeight
    const limit = lowPower ? 650000 : 2400000
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        lowPower ? 1 : 1.7,
        Math.sqrt(limit / (canvas.clientWidth * viewH)),
      ),
    )
    mirror.camera.layers.set(lowPower ? 1 : 0)
    renderer.setSize(canvas.clientWidth, viewH, false)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  function draw(fs, dt, menu) {
    // Reserve frame time for combat on devices with slow graphics.
    if (menu) slowFrames = 0
    else if (dt > 0.034) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if ((menu && lowPower) || (!menu && !lowPower && slowFrames >= 9)) {
      lowPower = !menu
      resize()
    }
    time += dt
    const [p, e] = fs
    const a = Math.min(1, dt * 6),
      dx = Math.abs(p.x - e.x),
      dz = Math.abs(p.z - e.z)
    blend = menu ? 0 : Math.min(1, blend + dt * 1.24)
    const smooth = blend * blend * (3 - 2 * blend)
    const narrow = clamp((1.25 - aspect) * 1.45)
    const intro = Math.max(7.08, 8.7 / aspect)
    const spread = Math.min(2.18, intro * 0.61 * aspect * 0.269)
    const menuY = 0.745 + narrow * 0.32
    const target = V((e.x + p.x) / 2, 0.88, (e.z + p.z) / 2)
    const range = Math.max(7.22, (dx + 3.65) / (0.55 * aspect) + dz * 0.28, 5.47 + dz * 1.26)
    if (menu) {
      focus.copy(V(0, menuY, 0))
      distance = intro
      shake = 0
    } else {
      focus.lerp(target, a)
      distance += (range - distance) * a
    }
    const ctr = V(0, menuY, 0).lerp(focus, smooth)
    const tilt = 0.077 + smooth * (0.34 + clamp(dz / 4) * 0.26 + 0.15 * clamp(1 - dx / 1.4) * clamp(dz))
    const d = intro + (distance - intro) * smooth
    shake *= Math.exp(-dt * 14)
    camera.position.set(
      ctr.x + (rand() - 0.5) * shake,
      ctr.y + d * sin(tilt) + (rand() - 0.5) * shake,
      d * cos(tilt) + ctr.z,
    )
    camera.lookAt(ctr)
    const far = 9.4,
      sw = Math.max(15.65, (camera.position.z + far) * 0.63 * aspect + Math.abs(ctr.x) * 1.6)
    const sh = Math.max(
      (camera.position.z + far) * 0.416,
      Math.min(sw / 2.4, (camera.position.z + far) * 0.52),
    )
    sky.position.set(ctr.x * 0.39, sh * 0.396, -far)
    sky.scale.set(Math.max(sw, sh * 2.4), sh, 1)
    fs.forEach((f, i) => {
      const side = i ? 1 : -1
      const pose = {
        ...f,
        x: f.x * smooth + side * spread * (1 - smooth),
        z: f.z * smooth,
        face: f.face * smooth - side * (pi / 2 - 0.135) * (1 - smooth),
      }
      actors[i].pose(pose, time)
      const { shadow, ring } = shadows[i]
      shadow.position.set(pose.x, 0.012, pose.z)
      shadow.rotation.z = pose.face + pi / 2
      ring.position.set(pose.x, 0.022, pose.z)
      ring.visible = blend > 0.82
    })
    drift(time)
    fx.animate(dt, fs)
    renderer.render(scene, camera)
  }
  function position(f, height = 2.26) {
    const p = V(f.x, height, f.z).project(camera)
    return [(p.x + 1) * 50, (1 - p.y) * 50]
  }
  return {
    draw,
    position,
    event(e, f) {
      fx.burst(e, f)
      if (e.type === 'hit' || e.type === 'parry') shake = e.big ? 0.2 : 0.093
    },
    clear: fx.clear,
  }
}
