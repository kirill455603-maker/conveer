import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  HemisphereLight,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  OctahedronGeometry,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { coords } from './grid'
import { recipes, ship } from './config'
import type { Game, Station } from './sim'
import type { BoardCamera } from './camera'

const shapes = {
  box: new BoxGeometry(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.09),
  drum: new CylinderGeometry(0.5, 0.5, 1, 12),
  pine: new ConeGeometry(0.5, 1, 8),
  stone: new DodecahedronGeometry(0.5),
  jewel: new OctahedronGeometry(0.5),
}
type Part = keyof typeof shapes
const ink = 0x233953,
  steel = 0x7794ae,
  ivory = 0xfff2ce,
  amber = 0xffad24,
  light = 0xadfaff
const paints = [
  0x416399, 0xb35727, 0xf65926, 0x955dde, 0x168bec, 0xffab18, 0xf33a89, 0x18b690, 0x29bfc7, 0xff7617,
  0x3777d8, 0xf54223,
]
const half = Math.PI / 2
const material = new MeshLambertMaterial()
const model = new Object3D(),
  tint = new Color()

// One draw call per shared primitive. Rebuild terrain only on a map or palette change.
class Batch {
  groups = new Map<Part, InstancedMesh>()
  x = 0
  z = 0
  yaw = 0
  constructor(private scene: Scene) {}
  begin() {
    for (const mesh of this.groups.values()) mesh.count = 0
    this.origin(0, 0)
  }
  origin(x: number, z: number, yaw = 0) {
    this.x = x
    this.z = z
    this.yaw = yaw
  }
  part(
    k: Part,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    roll = 0,
    slope = 0,
  ) {
    let mesh = this.groups.get(k)
    if (!mesh || mesh.count === mesh.instanceMatrix.count) {
      const old = mesh
      mesh = new InstancedMesh(shapes[k], material, old ? old.count * 2 : 64)
      mesh.frustumCulled = false
      mesh.count = old?.count ?? 0
      if (old) {
        mesh.instanceMatrix.array.set(old.instanceMatrix.array)
        mesh.setColorAt(0, tint)
        mesh.instanceColor!.array.set(old.instanceColor!.array)
        this.scene.remove(old)
        old.dispose()
      }
      this.groups.set(k, mesh)
      this.scene.add(mesh)
    }
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    model.position.set(this.x + x * c + z * s, y, this.z + z * c - x * s)
    model.rotation.set(slope, this.yaw + turn, roll, 'YXZ')
    model.scale.set(w, h, d)
    model.updateMatrix()
    mesh.setMatrixAt(mesh.count, model.matrix)
    mesh.setColorAt(mesh.count++, tint.setHex(color))
  }
  end() {
    for (const mesh of this.groups.values()) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
}

function island(b: Batch, g: Game, skin: number) {
  const n = g.l.n,
    mid = (n - 1) / 2
  b.begin()
  // Layered shoreline, beach and grass lip.
  for (const [y, w, h, c] of [
    [-0.63, 0.98, 0.1, 0x87fff1],
    [-0.56, 0.87, 0.14, 0x247986],
    [-0.4, 0.77, 0.3, 0xbc6442],
    [-0.26, 0.81, 0.15, 0xffb259],
    [-0.15, 0.85, 0.12, 0x3d9749],
    [-0.08, 0.86, 0.1, skin === 1 ? 0xffc861 : 0x8cda41],
    [-0.04, 0.08, 0.06, 0x599959],
  ]) {
    b.part('soft', c, 0, y, 0, n + w, h, n + w)
  }
  let seed = 373
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grass = [
    [0xb6e67a, 0xc4ee87],
    [0xffd582, 0xffe499],
    [0x6fd5c1, 0x8de6ce],
  ][skin] || [0xb6e67a, 0xc4ee87]
  for (let x = 0; x < n; x++)
    for (let z = 0; z < n; z++) {
      b.origin(x - mid, z - mid)
      b.part('soft', grass[(x + z) % 2], 0, -0.015, 0, 0.976, 0.06, 0.976)
      if (rand() > 0.55)
        for (let j = 0; j < 3; j++)
          b.part(
            'box',
            0x9bcd69,
            0.26 + rand() * 0.14,
            0.017,
            0.22 + rand() * 0.14,
            0.045,
            0.006,
            0.056,
            rand(),
          )
    }
  for (const p of g.l.blocks) {
    const [x, z] = coords(p, n)
    b.origin(x - mid, z - mid)
    b.part('drum', 0x70944e, 0, 0.02, 0, 0.95, 0.024, 0.84)
    for (const [u, v, r, c] of [
      [0.12, -0.06, 0.76, 0x7188a1],
      [-0.21, 0.21, 0.54, 0xa1b0bf],
      [-0.23, -0.22, 0.37, 0x556d88],
    ])
      b.part('stone', c, u, r * 0.28, v, r, r * 0.88, r, 0.4)
  }
  for (let j = 0; j < 4; j++) {
    b.origin(0, 0, j * half)
    const edge = n / 2 + 0.2
    for (let i = 0; i <= n; i++) {
      const x = i - n / 2
      if (i === 0 || i === n || i % 4 === 2) {
        const r = i === 0 ? 0.84 : i === n ? 0.53 : 0.37
        b.part('drum', 0x845036, x, 0.08, edge, 0.14, 0.38, 0.14)
        for (let t = 0; t < 3; t++) {
          const w = r * (0.78 - t * 0.13)
          b.part(
            'pine',
            [0x096c5a, 0x13975c, 0x3abd57][t],
            x,
            r * (0.43 + t * 0.28),
            edge,
            w,
            r * 0.87,
            w,
          )
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const u = x + rand() * 0.5 - 0.25,
            d = edge + rand() * 0.19 - 0.1
          b.part('stone', 0x529938, u, 0.01, d, 0.21, 0.18, 0.2)
          b.part('stone', k === 0 ? 0xff8253 : 0xfff5b5, u, 0.105, d, 0.12, 0.1, 0.12)
        }
      }
      if (i < n) b.part('stone', 0xab5237, x + 0.5, -0.42, edge + 0.17, 0.12 + rand() * 0.25, 0.14, 0.09)
    }
  }
  b.end()
}

function plant(b: Batch, m: Station) {
  const k = recipes[m.id].kind,
    color = paints[k]
  b.part('drum', 0x789955, 0.085, 0.025, 0.065, 1.2, 0.024, 1.16)
  b.part('soft', ink, 0, 0.105, 0, 1, 0.18, 1)
  b.part('soft', steel, 0, 0.195, 0, 0.95, 0.09, 0.95)
  b.part('soft', k === 0 ? 0x455877 : ivory, 0, 0.46, 0, 0.82, 0.52, 0.79)
  for (const i of [-1, 1]) {
    b.part('box', ink, i * 0.412, 0.49, 0, 0.035, 0.23, 0.58)
    for (const z of [-0.175, 0, 0.175]) b.part('box', light, i * 0.435, 0.49, z, 0.015, 0.135, 0.13)
    b.part('box', color, i * 0.34, 0.48, 0.396, 0.09, 0.52, 0.07)
  }
  // Door and illuminated front edge stay legible from above.
  b.part('box', ink, 0, 0.413, 0.408, 0.54, 0.4, 0.052)
  for (let i = 0; i < 3; i++) b.part('box', steel, 0, 0.583 - 0.068 * i, 0.442, 0.44, 0.045, 0.03)
  b.part('soft', m.off ? 0xf64a47 : amber, 0, 0.694, 0.42, 0.73, 0.11, 0.18)
  for (const x of [-0.27, 0, 0.27]) b.part('box', ink, x, 0.694, 0.514, 0.082, 0.103, 0.01, 0, -0.32)
  for (let i = 0; i < m.rank; i++)
    b.part('jewel', 0xffcf24, 0.31 - i * 0.14, 0.3, 0.48, 0.14, 0.21, 0.12)
  b.part('soft', ink, 0, 0.75, 0, 0.98, 0.11, 0.92)
  b.part('soft', color, 0, 0.824, 0, 0.91, 0.096, 0.86)
  if (k === 0) {
    for (const [x, z, w] of [
      [-0.31, 0.16, 0.36],
      [0.24, 0.13, 0.48],
      [0.26, -0.22, 0.48],
      [-0.22, -0.21, 0.52],
    ])
      b.part('stone', steel, x, 0.87, z, w, w * 0.86, w, 0.26)
    for (const [x, h, w, r, c] of [
      [-0.23, 1.17, 0.43, 0.46, 0x008cf4],
      [0.23, 1.21, 0.39, -0.52, 0x0764f8],
      [0, 1.32, 0.62, -0.12, 0x00dfff],
    ]) {
      b.part('jewel', c, x, h, 0, w, w * 1.85, w, 0.24, r)
      b.part('jewel', light, x - 0.05, h + 0.08, w * 0.37, w * 0.13, w * 0.48, w * 0.09, 0.24, r)
    }
  } else if (k === 11 || k === 10) {
    for (const i of [-1, 1]) {
      b.part('box', color, i * 0.245, 0.957, 0, 0.56, 0.1, 1.01, 0, -i * 0.46)
      for (let j = -2; j <= 2; j++)
        b.part(
          'box',
          k === 11 ? 0xff7941 : 0x68c2ff,
          i * 0.245,
          1.01,
          j * 0.19,
          0.56,
          0.039,
          0.05,
          0,
          -i * 0.46,
        )
    }
    b.part('box', ivory, 0, 1.116, 0, 0.08, 0.07, 1.02)
    b.part('drum', ink, -0.32, 1.17, -0.28, 0.036, 0.58, 0.036)
    b.part('box', 0xffdd32, -0.155, 1.37, -0.28, 0.32, 0.18, 0.033)
    for (const [x, y, z] of [
      [0.31, 0.32, 0.35],
      [0.35, 0.54, 0.31],
      [-0.33, 0.31, 0.39],
    ]) {
      b.part('soft', 0xde7922, x, y, z, 0.23, 0.24, 0.24)
      b.part('box', 0xffdf90, x, y, z, 0.061, 0.249, 0.25)
    }
  } else if (k === 2) {
    for (const [y, w, c] of [
      [0.93, 0.68, ink],
      [1.03, 0.6, steel],
      [1.1, 0.49, 0x95232a],
      [1.14, 0.39, 0xff7014],
      [1.16, 0.24, 0xffe848],
    ])
      b.part('drum', c, -0.08, y, 0.065, w, 0.1, w)
    for (let i = 0; i < 5; i++)
      b.part('drum', i % 2 ? ivory : 0xad3734, 0.29, 1 + i * 0.12, -0.27, 0.21, 0.13, 0.21)
    b.part('drum', ink, 0.29, 1.56, -0.27, 0.26, 0.09, 0.26)
  } else if (k === 1) {
    for (let i = -1; i <= 1; i++) {
      b.part('drum', 0x974614, i * 0.25, 1, 0, 0.24, 0.81, 0.24, 0, 0, half)
      b.part('drum', 0xffcf7a, i * 0.25, 1, 0.413, 0.19, 0.04, 0.19, 0, 0, half)
    }
    b.part('drum', steel, 0, 1.14, -0.08, 0.53, 0.06, 0.53, 0, 0, half)
  } else if (k === 5 || k === 9) {
    b.part('drum', ink, -0.19, 0.94, 0, 0.38, 0.21, 0.38)
    b.part('box', color, -0.14, 1.22, 0, 0.21, 0.57, 0.23, 0, -0.39)
    b.part('box', k === 9 ? light : amber, 0.17, 1.39, 0, 0.55, 0.17, 0.16, 0, -0.28)
    for (const x of [-0.03, 0.4]) b.part('stone', ink, x, 1.42 - x * 0.3, 0, 0.24, 0.24, 0.24)
  } else if (k === 6) {
    for (const i of [-1, 0, 1])
      b.part('drum', [0xf11b6f, 0x00c6ff, 0xfeda19][i + 1], i * 0.26, 1, 0, 0.246, 0.43, 0.246)
  } else {
    for (let i = -2; i <= 2; i++) b.part('drum', ink, 0.15 * i, 0.94, 0, 0.135, 0.68, 0.135, 0, 0, half)
    if (k === 4) b.part('soft', amber, 0, 1.11, 0, 0.83, 0.2, 0.26)
    if (k === 7) b.part('soft', 0xf4b238, 0, 1.18, 0, 0.36, 0.36, 0.36)
    if (k === 8)
      for (const i of [-1, 1]) b.part('box', light, 0.15 * i, 1.05, 0, 0.1, 0.08, 0.52, i * 0.62)
  }
  if (k !== 0 && k !== 11 && k !== 2) {
    b.part('drum', ink, -0.33, 0.98, -0.33, 0.14, 0.36, 0.14)
    b.part('stone', m.off ? 0xff433a : 0x48ff85, -0.33, 1.19, -0.33, 0.15, 0.16, 0.15)
  }
}

function network(b: Batch, g: Game) {
  const n = g.l.n,
    mid = (n - 1) / 2
  const raised = new Set<number>()
  for (const e of g.belts) {
    const path = e.path,
      points = path.map((p, i) => {
        const [x, z] = coords(p, n)
        const crossing = i > 0 && i < path.length - 1
        const h = crossing && raised.has(p) ? 0.53 : 0.14
        if (crossing) raised.add(p)
        return { x: x - mid, z: z - mid, h }
      })
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        u = points[i],
        angle = Math.atan2(u.x - a.x, u.z - a.z)
      b.origin(a.x, a.z, angle)
      const dy = u.h - a.h,
        slope = -Math.atan(dy)
      const length = Math.hypot(1, dy)
      b.part('box', ink, 0, a.h - 0.04 + dy * 0.5, 0.5, 0.53, 0.14, length + 0.02, 0, 0, slope)
      for (const j of [-1, 1])
        b.part(
          'box',
          dy ? amber : 0xc9e1ee,
          j * 0.234,
          a.h + 0.041 + dy * 0.5,
          0.5,
          0.064,
          0.087,
          length + 0.02,
          0,
          0,
          slope,
        )
      for (let j = 0; j < 5; j++) {
        const d = (j + ((g.elapsed * e.speed * 4) % 1)) / 5
        b.part('box', 0x536881, 0, a.h + 0.039 + dy * d, d, 0.39, 0.041, 0.16, 0, 0, slope)
      }
      for (const j of [-1, 1])
        b.part(
          'box',
          g.surge > 0 ? amber : light,
          j * 0.064,
          a.h + 0.075 + dy * 0.5,
          0.5,
          0.048,
          0.03,
          0.19,
          -j * 0.78,
          0,
          slope,
        )
      if (i < points.length - 1 && points[i + 1].x !== a.x && points[i + 1].z !== a.z)
        b.part('drum', steel, 0, u.h, 1, 0.57, 0.122, 0.57)
    }
    for (const item of e.items) {
      const i = Math.min(points.length - 2, Math.floor(item.d)),
        f = item.d - i
      const a = points[i],
        u = points[i + 1]
      b.origin(a.x + (u.x - a.x) * f, a.z + (u.z - a.z) * f, Math.atan2(u.x - a.x, u.z - a.z))
      const h = 0.31 + a.h + (u.h - a.h) * f
      if (item.id === 0) {
        b.part('jewel', 0x00baff, 0, h, 0, 0.44, 0.59, 0.44, g.elapsed)
        b.part('jewel', light, -0.06, h + 0.045, 0.12, 0.115, 0.24, 0.105)
      } else if (item.id === 1) {
        for (const x of [-0.105, 0.105]) b.part('drum', 0xd88132, x, h, 0, 0.21, 0.38, 0.21, 0, 0, half)
      } else {
        b.part('soft', item.id === 2 ? 0xe1f4ff : amber, 0, h - 0.03, 0, 0.37, 0.27, 0.36)
        b.part('box', item.id === 2 ? steel : ivory, 0, h - 0.028, 0, 0.09, 0.28, 0.37)
      }
    }
  }
}

export class World {
  scene = new Scene()
  camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 180)
  ground = new Batch(this.scene)
  buildings = new Batch(this.scene)
  moving = new Batch(this.scene)
  frameKey = ''
  groundKey = ''
  layoutKey = ''
  renderer: WebGLRenderer
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    const sun = new DirectionalLight(0xfff3d7, 2.18)
    sun.position.set(-4, 9, 5)
    this.scene.add(new HemisphereLight(0xfffaff, 0xbcceff, 1.85), sun)
    this.resize()
  }
  resize() {
    this.frameKey = ''
    this.renderer.setSize(innerWidth, innerHeight, false)
  }
  draw(g: Game, view: BoardCamera, skin: number, t: number) {
    const n = g.l.n,
      mid = (n - 1) / 2
    const key = [n, skin, ...g.l.blocks].join()
    if (key !== this.groundKey) {
      island(this.ground, g, skin)
      this.groundKey = key
    }
    const layout = n + '|' + g.nodes.map((m) => [m.pos, m.id, m.facing, m.rank, +m.off].join()).join('|')
    // Static frames stay in the compositor until the camera or model changes.
    const frame = [key, layout, view.x, view.y, view.angle, view.tilt, view.size].join(':')
    if (!g.started && frame === this.frameKey) return
    this.frameKey = g.started ? '' : frame
    const b = this.buildings
    if (this.layoutKey !== layout) {
      b.begin()
      for (const m of g.nodes) {
        const [x, z] = coords(m.pos, n)
        b.origin(x - mid, z - mid, -m.facing * half)
        plant(b, m)
      }
      b.end()
      this.layoutKey = layout
    }
    const moving = this.moving
    moving.begin()
    network(moving, g)
    for (const m of g.nodes) {
      if (m.off) continue
      const [x, z] = coords(m.pos, n)
      moving.origin(x - mid, z - mid, -m.facing * half)
      if (recipes[m.id].kind === 2 && m.timer > 0) {
        for (let i = 0; i < 3; i++) {
          const f = (t * 0.7 + i / 3) % 1,
            r = 0.23 * (1 - f)
          moving.part('stone', 0xfff3dd, 0.29 + f * 0.35, 1.66 + f * 0.86, -0.27, r, r, r)
        }
      }
      if (m.id === ship && g.recent.length && g.elapsed - g.recent.at(-1)! < 0.78) {
        const f = (g.elapsed - g.recent.at(-1)!) / 0.78
        for (let i = 0; i < 9; i++)
          moving.part(
            'box',
            i % 2 ? amber : light,
            Math.sin(i * 5) * f,
            1 + Math.sin(f * Math.PI) * 0.93,
            Math.cos(i * 5) * f,
            0.076,
            0.12,
            0.04,
            t,
            i + t * 3,
          )
      }
    }
    moving.end()
    const cam = this.camera,
      a = view.angle,
      tilt = view.tilt,
      s = view.size
    cam.left = -view.x / s
    cam.right = (innerWidth - view.x) / s
    cam.top = view.y / s
    cam.bottom = (view.y - innerHeight) / s
    cam.position
      .set(Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt))
      .multiplyScalar(70)
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    this.renderer.render(this.scene, cam)
  }
}
