// The arithmetic behind every figure of the TurboQuant post. Pure functions,
// no React, so the same numbers can be checked outside the browser.
//
// Units: a "z-vector" is a vector scaled so that its squared length is d. A
// perfectly even vector then has every coordinate equal to +1 or -1, and a
// randomly rotated vector has coordinates that follow a bell curve with
// mean 0 and spread 1 (for d = 128, a Beta curve that is almost exactly that).

import { normals } from '../../../story/seeded'

// ---------------------------------------------------------------------------
// The bell curve
// ---------------------------------------------------------------------------

/** Error function, Abramowitz and Stegun 7.1.26 (error below 1.5e-7). */
export function erf(x: number): number {
  const s = x < 0 ? -1 : 1
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a)
  return s * y
}
export const pdf = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)
export const cdf = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2))

const BIG = 12

/** Mass, mean and mean square of the bell curve between a and b. */
function binStats(a: number, b: number) {
  const lo = Math.max(a, -BIG)
  const hi = Math.min(b, BIG)
  const mass = cdf(hi) - cdf(lo)
  const m1 = pdf(lo) - pdf(hi)
  const m2 = mass + (lo * pdf(lo) - hi * pdf(hi))
  return { mass, m1, m2 }
}

export const boundariesOf = (levels: number[]) => {
  const b = [-Infinity]
  for (let i = 0; i < levels.length - 1; i++) b.push((levels[i] + levels[i + 1]) / 2)
  b.push(Infinity)
  return b
}

/** Average squared error of snapping a bell-curve value to the nearest of `levels`. */
export function bellError(levels: number[]): number {
  const sorted = [...levels].sort((p, q) => p - q)
  const b = boundariesOf(sorted)
  let total = 0
  for (let i = 0; i < sorted.length; i++) {
    const { mass, m1, m2 } = binStats(b[i], b[i + 1])
    total += m2 - 2 * sorted[i] * m1 + sorted[i] * sorted[i] * mass
  }
  return total
}

/** One round of Lloyd-Max: move each level to the mean of the bell curve inside its bin. */
export function lloydStep(levels: number[]): number[] {
  const sorted = [...levels].sort((p, q) => p - q)
  const b = boundariesOf(sorted)
  return sorted.map((c, i) => {
    const { mass, m1 } = binStats(b[i], b[i + 1])
    return mass > 1e-12 ? m1 / mass : c
  })
}

const lmCache = new Map<number, number[]>()
/** The best 2^bits levels for the bell curve (Lloyd-Max run to convergence). */
export function bellLevels(bits: number): number[] {
  const hit = lmCache.get(bits)
  if (hit) return hit
  const n = 2 ** bits
  let c = Array.from({ length: n }, (_, i) => -2 + (4 * (i + 0.5)) / n)
  for (let k = 0; k < 400; k++) c = lloydStep(c)
  lmCache.set(bits, c)
  return c
}

/** Evenly spaced levels that reach out to +-reach. */
export const evenLevels = (bits: number, reach: number) => {
  const n = 2 ** bits
  return Array.from({ length: n }, (_, i) => -reach + ((2 * reach) / n) * (i + 0.5))
}

/** The paper's bounds on the squared error of a unit vector at b bits per number. */
export const lowerBound = (bits: number) => 4 ** -bits
export const upperBound = (bits: number) => ((Math.sqrt(3) * Math.PI) / 2) * 4 ** -bits

// ---------------------------------------------------------------------------
// Snapping
// ---------------------------------------------------------------------------

export function nearest(x: number, levels: number[]): number {
  let best = 0
  let bd = Infinity
  for (let i = 0; i < levels.length; i++) {
    const d = Math.abs(x - levels[i])
    if (d < bd) {
      bd = d
      best = i
    }
  }
  return best
}

export const snapAll = (xs: ArrayLike<number>, levels: number[]) => {
  const idx = new Int16Array(xs.length)
  const out = new Float64Array(xs.length)
  for (let i = 0; i < xs.length; i++) {
    idx[i] = nearest(xs[i], levels)
    out[i] = levels[idx[i]]
  }
  return { idx, out }
}

export const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}
export const sumSq = (a: ArrayLike<number>) => dot(a, a)

// ---------------------------------------------------------------------------
// Rotations and random projections
// ---------------------------------------------------------------------------

/** A random rotation (orthonormal rows) built by Gram-Schmidt on Gaussian rows. */
export function randomRotation(d: number, seed: number): Float64Array {
  const g = normals(seed, d * d)
  const m = new Float64Array(d * d)
  for (let i = 0; i < d; i++) {
    const row = new Float64Array(d)
    for (let j = 0; j < d; j++) row[j] = g[i * d + j]
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < i; k++) {
        let p = 0
        for (let j = 0; j < d; j++) p += row[j] * m[k * d + j]
        for (let j = 0; j < d; j++) row[j] -= p * m[k * d + j]
      }
    }
    let n = 0
    for (let j = 0; j < d; j++) n += row[j] * row[j]
    n = Math.sqrt(n)
    for (let j = 0; j < d; j++) m[i * d + j] = row[j] / n
  }
  return m
}

export function matVec(m: Float64Array, v: ArrayLike<number>, d = v.length): Float64Array {
  const out = new Float64Array(d)
  for (let i = 0; i < d; i++) {
    let s = 0
    const o = i * d
    for (let j = 0; j < d; j++) s += m[o + j] * v[j]
    out[i] = s
  }
  return out
}
export function matTVec(m: Float64Array, v: ArrayLike<number>, d = v.length): Float64Array {
  const out = new Float64Array(d)
  for (let i = 0; i < d; i++) {
    const vi = v[i]
    const o = i * d
    for (let j = 0; j < d; j++) out[j] += m[o + j] * vi
  }
  return out
}

/** A d x d matrix of independent bell-curve numbers (the random directions of the sign step). */
export const gaussianMatrix = (d: number, seed: number) => Float64Array.from(normals(seed, d * d))

/** The sign step's estimate of <q, r> from the signs of S r alone (the paper's Definition 1). */
export function signEstimate(S: Float64Array, Sq: ArrayLike<number>, signs: ArrayLike<number>, rNorm: number, d: number) {
  let s = 0
  for (let i = 0; i < d; i++) s += signs[i] * Sq[i]
  return (Math.sqrt(Math.PI / 2) / d) * rNorm * s
}

export const signsOf = (v: ArrayLike<number>) => Int8Array.from(Array.from(v as ArrayLike<number>, (x) => (x >= 0 ? 1 : -1)))
