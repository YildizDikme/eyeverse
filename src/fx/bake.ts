import {
  CanvasTexture,
  Data3DTexture,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  RGFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three'
import anatomy from '../eye/anatomy.json' with { type: 'json' }
import { mulberry } from '../core/math.ts'

/** Lid margins in iris-plane units, resampled for lookup by x in [-3, 3]. */
export function marginTexture() {
  const { irisX, irisY, irisPx } = anatomy.image
  const read = (line: number[][], x: number) => {
    let i = 0
    while (i < line.length - 2 && x > line[i + 1][0]) i++
    const [a, b] = [line[i], line[i + 1]]
    return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))
  }
  const n = 512
  const raw = Array.from({ length: n }, (_, i) => {
    const px = irisX + (((i + 0.5) / n) * 6 - 3) * irisPx
    return [(irisY - read(anatomy.upper, px)) / irisPx, (irisY - read(anatomy.lower, px)) / irisPx]
  })
  const data = new Uint16Array(n * 2)
  for (let i = 0; i < n; i++) {
    // The traced polyline has corners. A short blur makes it a lid.
    for (let c = 0; c < 2; c++) {
      let sum = 0
      let weight = 0
      for (let k = -5; k <= 5; k++) {
        const w = Math.exp(-(k * k) / 10)
        sum += raw[Math.min(n - 1, Math.max(0, i + k))][c] * w
        weight += w
      }
      data[i * 2 + c] = DataUtils.toHalfFloat(sum / weight)
    }
  }
  const t = new DataTexture(data, n, 1, RGFormat, HalfFloatType)
  t.minFilter = t.magFilter = LinearFilter
  t.needsUpdate = true
  return t
}

/** Four tiling noises in one volume: fbm, fbm, ridged fbm, cellular. */
export function noiseVolume(size = 64) {
  const random = mulberry(11)
  const lattices = [4, 8, 16, 32].map((n) => ({
    n,
    v: Float32Array.from({ length: n * n * n * 3 }, () => random()),
  }))
  const cells = 7
  const seeds = Float32Array.from({ length: cells ** 3 * 3 }, () => random())
  const data = new Uint8Array(size ** 3 * 4)
  const ease = (t: number) => t * t * (3 - 2 * t)
  const value = (l: (typeof lattices)[number], c: number, x: number, y: number, z: number) => {
    const { n, v } = l
    const X = x * n, Y = y * n, Z = z * n
    const x0 = Math.floor(X), y0 = Math.floor(Y), z0 = Math.floor(Z)
    const fx = ease(X - x0), fy = ease(Y - y0), fz = ease(Z - z0)
    const at = (i: number, j: number, k: number) =>
      v[(((z0 + k) % n) * n * n + ((y0 + j) % n) * n + ((x0 + i) % n)) * 3 + c]
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    return mix(
      mix(mix(at(0, 0, 0), at(1, 0, 0), fx), mix(at(0, 1, 0), at(1, 1, 0), fx), fy),
      mix(mix(at(0, 0, 1), at(1, 0, 1), fx), mix(at(0, 1, 1), at(1, 1, 1), fx), fy),
      fz,
    )
  }
  let o = 0
  for (let k = 0; k < size; k++)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = i / size, y = j / size, z = k / size
        let a = 0, b = 0, r = 0, gain = 0.5
        for (const l of lattices) {
          a += value(l, 0, x, y, z) * gain
          b += value(l, 1, x, y, z) * gain
          r += (1 - Math.abs(value(l, 2, x, y, z) * 2 - 1)) * gain
          gain *= 0.5
        }
        const cx = x * cells, cy = y * cells, cz = z * cells
        let near = 9
        for (let dz = -1; dz <= 1; dz++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const gx = Math.floor(cx) + dx, gy = Math.floor(cy) + dy, gz = Math.floor(cz) + dz
              const w = (v: number) => ((v % cells) + cells) % cells
              const s = (w(gz) * cells * cells + w(gy) * cells + w(gx)) * 3
              const d = (gx + seeds[s] - cx) ** 2 + (gy + seeds[s + 1] - cy) ** 2 + (gz + seeds[s + 2] - cz) ** 2
              if (d < near) near = d
            }
        data[o++] = Math.min(255, a * 272)
        data[o++] = Math.min(255, b * 272)
        data[o++] = Math.min(255, r * 272)
        data[o++] = Math.min(255, (1 - Math.min(1, Math.sqrt(near))) * 255)
      }
  const t = new Data3DTexture(data, size, size, size)
  t.format = RGBAFormat
  t.type = UnsignedByteType
  t.minFilter = t.magFilter = LinearFilter
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

/** Renders one tiling texture on the graphics card, with mipmaps. */
function bake(gl: WebGLRenderer, size: number, fragment: string) {
  const target = new WebGLRenderTarget(size, size, {
    type: UnsignedByteType,
    format: RGBAFormat,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
    anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
  })
  const material = new ShaderMaterial({
    depthTest: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: tiling + fragment,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const previous = gl.getRenderTarget()
  gl.setRenderTarget(target)
  gl.render(new Scene().add(quad), new OrthographicCamera())
  gl.setRenderTarget(previous)
  material.dispose()
  quad.geometry.dispose()
  return target
}
const tiling = /* glsl */ `
      varying vec2 vUv;
      vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float n2(vec2 p, vec2 per) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        #define H(o) h2(mod(i + o, per) + per.x * 0.37).x
        return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1)), f.x), f.y);
      }
      vec2 cells(vec2 uv, vec2 per) {
        uv.x += (n2(uv * vec2(12.0, 8.0), vec2(12.0, 8.0)) - 0.5) * 0.05;
        uv.y += (n2(uv * vec2(20.0, 9.0) + 3.0, vec2(20.0, 9.0)) - 0.5) * 0.05;
        vec2 p = uv * per, i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), o = h2(mod(i + g, per) + 7.0); float d = length(g + o - f);
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        return vec2(a, b - a);
      }
`

/**
 * Tiling polar detail for the iris: r fibres, g filaments, b crypts, a grain.
 * u runs around the pupil and v runs outwards.
 */
export const detailTexture = (gl: WebGLRenderer) =>
  bake(gl, 1024, /* glsl */ `
      float strands(vec2 uv, float n, float m) {
        float bend = (n2(uv * vec2(8.0, 6.0), vec2(8.0, 6.0)) - 0.5) * 0.05 + (n2(uv * vec2(24.0, 12.0), vec2(24.0, 12.0)) - 0.5) * 0.012;
        vec2 p = vec2(uv.x + bend, uv.y);
        return n2(p * vec2(n, m), vec2(n, m));
      }
      void main() {
        float a = strands(vUv, 48.0, 3.0), b = strands(vUv + 0.31, 110.0, 5.0), c = strands(vUv + 0.67, 240.0, 8.0);
        float ridge = 1.0 - abs(b * 2.0 - 1.0);
        float fibre = a * 0.35 + ridge * ridge * 0.40 + c * 0.25;
        vec2 w = cells(vUv, vec2(22.0, 5.0)), x = cells(vUv + 0.5, vec2(46.0, 11.0));
        float net = max(1.0 - smoothstep(0.0, 0.10, w.y), (1.0 - smoothstep(0.0, 0.11, x.y)) * 0.62);
        float crypt = smoothstep(0.15, 0.75, w.x) * 0.6 + n2(vUv * vec2(18.0, 9.0), vec2(18.0, 9.0)) * 0.4;
        float grain = n2(vUv * 256.0, vec2(256.0)) * 0.5 + h2(floor(vUv * 1024.0)).x * 0.5;
        gl_FragColor = vec4(fibre, net, crypt, grain);
      }`)

/**
 * The skin of an eyelid, two world units wide. r: height of the small plates
 * between its lines. g: long folds along the lid. b: colour. a: a random tilt
 * for every plate, so that they catch the light one by one.
 */
export const lidTexture = (gl: WebGLRenderer) =>
  bake(gl, 2048, /* glsl */ `
      // Distance to the border of the nearest cell, and a value for that cell.
      vec2 plates(vec2 uv, vec2 per, float warp) {
        vec2 w = vec2(n2(uv * vec2(14.0, 18.0), vec2(14.0, 18.0)), n2(uv * vec2(17.0, 13.0) + 5.0, vec2(17.0, 13.0))) - 0.5;
        vec2 p = (uv + w * warp) * per, i = floor(p), f = fract(p), id = vec2(0.0); float a = 9.0, b = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), k = mod(i + g, per), o = 0.12 + 0.76 * h2(k + 7.0); float d = length(g + o - f);
          if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d;
        }
        return vec2(b - a, h2(id + 31.0).x);
      }
      float fold(vec2 uv, vec2 per, float sharp) {
        uv.y += (n2(uv * vec2(5.0, 4.0), vec2(5.0, 4.0)) - 0.5) * 0.075;
        return pow(1.0 - abs(n2(uv * per, per) * 2.0 - 1.0), sharp);
      }
      void main() {
        vec2 a = plates(vUv, vec2(74.0, 118.0), 0.045), b = plates(vUv + 0.37, vec2(150.0, 214.0), 0.022), c = plates(vUv + 0.71, vec2(300.0, 340.0), 0.0);
        float height = 0.20 * smoothstep(0.0, 0.60, a.x) + 0.45 * smoothstep(0.0, 0.62, b.x) + 0.35 * smoothstep(0.0, 0.62, c.x);
        float folds = fold(vUv, vec2(4.0, 26.0), 4.0) * 0.55 + fold(vUv + 0.41, vec2(9.0, 64.0), 4.0) * 0.45;
        float tone = n2(vUv * vec2(6.0, 8.0), vec2(6.0, 8.0)) * 0.6 + n2(vUv * vec2(19.0, 23.0), vec2(19.0, 23.0)) * 0.4;
        gl_FragColor = vec4(height, folds, tone, a.y * 0.45 + b.y * 0.55);
      }`)

/**
 * The room reflected in the cornea: a tall window crossed by branches, a
 * narrow window to the left and a faint one behind the viewer.
 */
export function studioTexture() {
  const W = 2048, H = 1024
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  const random = mulberry(5)
  const X = (azimuth: number) => (azimuth / 360 + 0.5) * W
  const Y = (elevation: number) => (0.5 - elevation / 180) * H
  const sky = c.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#0b1016')
  sky.addColorStop(0.42, '#15171c')
  sky.addColorStop(0.55, '#1c1210')
  sky.addColorStop(1, '#2a130a')
  c.fillStyle = sky
  c.fillRect(0, 0, W, H)
  const glow = (az: number, el: number, r: number, color: string) => {
    const g = c.createRadialGradient(X(az), Y(el), 0, X(az), Y(el), r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(X(az) - r, Y(el) - r, r * 2, r * 2)
  }
  glow(-70, -18, 260, 'rgba(255,130,50,.35)')
  glow(150, 10, 380, 'rgba(70,130,190,.25)')
  const branch = (x: number, y: number, a: number, w: number, n: number) => {
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    const twigs: [number, number, number][] = []
    for (let i = 0; i < n; i++) {
      a += (random() - 0.5) * 0.4
      x += Math.cos(a) * 9
      y += Math.sin(a) * 9
      c.lineTo(x, y)
      if (random() < 0.32) twigs.push([x, y, a + (random() < 0.5 ? -1 : 1) * (0.4 + random() * 0.6)])
    }
    c.stroke()
    if (w > 1.4) for (const [bx, by, ba] of twigs) branch(bx, by, ba, w * 0.62, Math.round(n * 0.6))
  }
  const windowAt = (az0: number, az1: number, el0: number, el1: number, panes: number, light: string, limbs: number, lower = '#f4f8ff') => {
    const x0 = X(az0), x1 = X(az1), y0 = Y(el1), y1 = Y(el0)
    c.save()
    c.filter = 'blur(1.2px)'
    const g = c.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, light)
    g.addColorStop(1, lower)
    const pane = (x1 - x0) / panes
    c.beginPath()
    for (let i = 0; i < panes; i++) c.rect(x0 + i * pane + 2, y0, pane - 5, y1 - y0)
    c.fillStyle = g
    c.fill()
    c.clip()
    c.strokeStyle = '#0a1016'
    c.lineCap = 'round'
    for (let i = 0; i < limbs; i++) branch(x0 + random() * (x1 - x0), y0 - 8, Math.PI / 2 + (random() - 0.5) * 0.7, 6, 13)
    c.restore()
  }
  windowAt(50, 72, 12, 31, 3, '#9cc4e6', 5)
  windowAt(-103, -92, 20, 42, 2, '#8fbcf0', 4)
  windowAt(-7, 9, 15, 25, 3, '#22384f', 5, '#6f8ba6')
  c.globalAlpha = 0.55
  windowAt(118, 150, -30, -16, 1, '#ffd2a0', 2)
  const t = new CanvasTexture(canvas)
  t.wrapS = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.anisotropy = 4
  return t
}
