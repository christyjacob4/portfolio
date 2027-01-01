// Live arithmetic for the figures: a deep random network (forward and backward), a
// polynomial fit with a weight penalty, and the small normalisation helpers.
// Everything is seeded, so the server and the browser compute the same numbers.

import { normals } from '@/components/story/seeded'

// ---------------------------------------------------------------------------
// A deep network of random weights, and the size of the signal in every layer
// ---------------------------------------------------------------------------

export type Arch = 'plain' | 'residual' | 'plain-norm' | 'residual-norm' | 'post-norm'

export const SIM_WIDTH = 96
export const SIM_MAX_DEPTH = 50
const PROBES = 4

type Pool = { W: Float64Array[]; x0: Float64Array; v: Float64Array[] }
let pool: Pool | null = null

function getPool(pixels: number[]): Pool {
  if (pool) return pool
  const D = SIM_WIDTH
  const W: Float64Array[] = []
  for (let l = 0; l < SIM_MAX_DEPTH; l++) W.push(Float64Array.from(normals(1000 + l, D * D)))
  // the first layer: the running-example 7 (784 pixels) through a random 784 x D matrix, scaled to unit size
  const W0 = normals(999, D * pixels.length)
  const n = Math.sqrt(pixels.reduce((s, p) => s + p * p, 0)) || 1
  const x0 = new Float64Array(D)
  for (let i = 0; i < D; i++) {
    let s = 0
    for (let j = 0; j < pixels.length; j++) s += W0[i * pixels.length + j] * pixels[j]
    x0[i] = s / n
  }
  const v: Float64Array[] = []
  for (let k = 0; k < PROBES; k++) {
    const r = normals(2000 + k, D)
    const m = Math.sqrt(r.reduce((s, a) => s + a * a, 0))
    v.push(Float64Array.from(r.map((a) => a / m)))
  }
  pool = { W, x0, v }
  return pool
}

export type SimResult = {
  /** Size of the activations in layer 0..L (root mean square per number). Layer 0 is the input, size 1. */
  forward: number[]
  /** Size of the gradient in layer 0..L, relative to the gradient at the output (which is 1). */
  backward: number[]
}

function layerNorm(h: Float64Array) {
  const D = h.length
  let m = 0
  for (let i = 0; i < D; i++) m += h[i]
  m /= D
  let v = 0
  for (let i = 0; i < D; i++) v += (h[i] - m) * (h[i] - m)
  v /= D
  const sd = Math.sqrt(v + 1e-5)
  const xh = new Float64Array(D)
  for (let i = 0; i < D; i++) xh[i] = (h[i] - m) / sd
  return { xh, sd }
}
/** Gradient through layer norm (no scale, no shift). */
function layerNormBack(dy: Float64Array, xh: Float64Array, sd: number) {
  const D = dy.length
  let a = 0
  let b = 0
  for (let i = 0; i < D; i++) {
    a += dy[i]
    b += dy[i] * xh[i]
  }
  a /= D
  b /= D
  const dx = new Float64Array(D)
  for (let i = 0; i < D; i++) dx[i] = (dy[i] - a - xh[i] * b) / sd
  return dx
}

/**
 * Push the running-example 7 through `depth` random layers of width 48 and
 * send a gradient back. `gain` scales the starting weights: 1 is the standard
 * choice that keeps the size of the signal steady through a plain ReLU layer.
 */
export function simulate(arch: Arch, depth: number, gain: number, pixels: number[], small = false): SimResult {
  const D = SIM_WIDTH
  const { W, x0, v } = getPool(pixels)
  const s = gain * Math.sqrt(2 / D) * (small ? 1 / Math.sqrt(depth) : 1)
  const norm = arch === 'plain-norm' || arch === 'residual-norm'
  const residual = arch === 'residual' || arch === 'residual-norm' || arch === 'post-norm'

  const hs: Float64Array[] = [x0]
  const cache: { a: Float64Array; mask: Uint8Array; xh?: Float64Array; sd?: number; xhp?: Float64Array; sdp?: number }[] = []
  for (let l = 0; l < depth; l++) {
    const h = hs[l]
    let src = h
    let xh: Float64Array | undefined
    let sd: number | undefined
    if (norm) {
      const ln = layerNorm(h)
      src = ln.xh
      xh = ln.xh
      sd = ln.sd
    }
    const a = new Float64Array(D)
    const mask = new Uint8Array(D)
    for (let i = 0; i < D; i++) {
      if (src[i] > 0) {
        a[i] = src[i]
        mask[i] = 1
      }
    }
    const z = new Float64Array(D)
    const Wl = W[l]
    for (let i = 0; i < D; i++) {
      let t = 0
      for (let j = 0; j < D; j++) t += Wl[i * D + j] * a[j]
      z[i] = s * t
    }
    let next = z
    if (residual) {
      next = new Float64Array(D)
      for (let i = 0; i < D; i++) next[i] = h[i] + z[i]
    }
    let xhp: Float64Array | undefined
    let sdp: number | undefined
    if (arch === 'post-norm') {
      const ln = layerNorm(next)
      next = ln.xh
      xhp = ln.xh
      sdp = ln.sd
    }
    cache.push({ a, mask, xh, sd, xhp, sdp })
    hs.push(next)
  }
  const forward = hs.map((h) => Math.sqrt(h.reduce((t, x) => t + x * x, 0) / D))

  // backward, for several random probe directions at the output; report the root mean square of their norms
  const acc = new Float64Array(depth + 1)
  for (let k = 0; k < PROBES; k++) {
    let dh: Float64Array = Float64Array.from(v[k])
    acc[depth] += 1
    for (let l = depth - 1; l >= 0; l--) {
      const c = cache[l]
      let dnext = dh
      if (arch === 'post-norm') dnext = layerNormBack(dh, c.xhp!, c.sdp!)
      const Wl = W[l]
      const da = new Float64Array(D)
      for (let j = 0; j < D; j++) {
        let t = 0
        for (let i = 0; i < D; i++) t += Wl[i * D + j] * dnext[i]
        da[j] = s * t * c.mask[j]
      }
      let dsrc: Float64Array = da
      if (norm) dsrc = layerNormBack(da, c.xh!, c.sd!)
      const out = new Float64Array(D)
      for (let i = 0; i < D; i++) out[i] = dsrc[i] + (residual ? dnext[i] : 0)
      dh = out
      acc[l] += dh.reduce((t, x) => t + x * x, 0)
    }
  }
  const backward = Array.from(acc, (x) => Math.sqrt(x / PROBES))
  return { forward, backward }
}

// ---------------------------------------------------------------------------
// A wiggly fit with a penalty on large weights (ridge regression on a polynomial)
// ---------------------------------------------------------------------------

export const FIT_DEGREE = 9
export const FIT_N = 12

const truth = (x: number) => Math.sin(2.2 * Math.PI * x)

let points: { x: number[]; y: number[]; tx: number[]; ty: number[] } | null = null
export function fitPoints() {
  if (points) return points
  const n1 = normals(71, FIT_N)
  const n2 = normals(72, 40)
  const x = Array.from({ length: FIT_N }, (_, i) => (i + 0.5) / FIT_N)
  const y = x.map((xi, i) => truth(xi) + 0.3 * n1[i])
  const tx = Array.from({ length: 40 }, (_, i) => (i + 0.5) / 40)
  const ty = tx.map((xi, i) => truth(xi) + 0.3 * n2[i])
  points = { x, y, tx, ty }
  return points
}
export const truthAt = truth

const feat = (x: number) => Array.from({ length: FIT_DEGREE + 1 }, (_, k) => Math.pow(2 * x - 1, k))

function solve(A: number[][], b: number[]): number[] {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  const w = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let t = M[r][n]
    for (let k = r + 1; k < n; k++) t -= M[r][k] * w[k]
    w[r] = t / M[r][r]
  }
  return w
}

/** Fit a degree-9 polynomial to the 12 points with penalty lambda on the squared weights. */
export function ridgeFit(lambda: number) {
  const { x, y, tx, ty } = fitPoints()
  const P = FIT_DEGREE + 1
  const F = x.map(feat)
  const A: number[][] = Array.from({ length: P }, () => new Array(P).fill(0))
  const b = new Array(P).fill(0)
  for (let i = 0; i < x.length; i++)
    for (let r = 0; r < P; r++) {
      b[r] += F[i][r] * y[i]
      for (let c = 0; c < P; c++) A[r][c] += F[i][r] * F[i][c]
    }
  for (let r = 0; r < P; r++) A[r][r] += lambda
  const w = solve(A, b)
  const at = (xv: number) => feat(xv).reduce((s, f, k) => s + f * w[k], 0)
  const mse = (xs: number[], ys: number[]) => xs.reduce((s, xv, i) => s + (at(xv) - ys[i]) ** 2, 0) / xs.length
  const curve = Array.from({ length: 121 }, (_, i) => {
    const xv = i / 120
    return [xv, at(xv)] as const
  })
  return { w, curve, train: mse(x, y), test: mse(tx, ty), size: Math.sqrt(w.reduce((s, a) => s + a * a, 0)) }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

export function sci(x: number): string {
  if (!isFinite(x)) return '∞'
  if (x === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(x)))
  if (e >= -2 && e <= 3) return Number(x.toPrecision(2)).toString()
  const m = x / Math.pow(10, e)
  return `${m.toFixed(1)} × 10${toSup(e)}`
}
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
const toSup = (n: number) => String(n).split('').map((c) => SUP[c]).join('')
