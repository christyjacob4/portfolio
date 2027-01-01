// Bigger computations for the figures on bias: many keys, one query, each key
// compressed by the real procedure. Pure, seeded.

import { normals, rng } from '../../../story/seeded'
import { D, SEED, QUERY, rotation } from './example'
import { bellLevels, dot, matVec, nearest, sumSq } from './math'

/** A random key with the shape of the running one: a few large coordinates, a leaning towards the query. */
export function randomKey(i: number): Float64Array {
  const r = rng(1000 + i)
  const g = normals(5000 + i, D)
  const v = new Float64Array(D)
  for (let j = 0; j < D; j++) v[j] = g[j] * 0.24
  for (let k = 0; k < 3; k++) v[Math.floor(r() * D)] = (r() < 0.5 ? -1 : 1) * (3 + 5 * r())
  // scale the spiky part to length^2 = 0.8 D, then lean it towards the query
  const f = Math.sqrt((0.8 * D) / sumSq(v))
  const lean = -0.35 + 1.15 * r()
  const out = new Float64Array(D)
  for (let j = 0; j < D; j++) out[j] = v[j] * f + lean * QUERY[j]
  const f2 = Math.sqrt(D / sumSq(out))
  for (let j = 0; j < D; j++) out[j] *= f2
  return out
}

export type Pair = { truth: number; rounded: number; corrected: number }

/**
 * For keys i in [from, to): the true score, the score after rounding alone at `bits`,
 * and the score after (bits - 1) rounding plus the sign correction.
 */
export function estimatePairs(from: number, to: number, bits: number): Pair[] {
  const R = rotation(SEED.rot)
  const qr = matVec(R, QUERY)
  const qq = sumSq(qr)
  const lvFull = bellLevels(bits)
  const lvLess = bellLevels(bits - 1)
  const out: Pair[] = []
  const root = Math.sqrt(Math.PI / 2) / D
  for (let i = from; i < to; i++) {
    const k = randomKey(i)
    const y = matVec(R, k)
    let sFull = 0
    let sLess = 0
    const res = new Float64Array(D)
    for (let j = 0; j < D; j++) {
      sFull += qr[j] * lvFull[nearest(y[j], lvFull)]
      const a = lvLess[nearest(y[j], lvLess)]
      sLess += qr[j] * a
      res[j] = y[j] - a
    }
    const rn = Math.sqrt(sumSq(res))
    const c1 = dot(qr, res) / rn
    const perp = Math.sqrt(Math.max(0, qq - c1 * c1))
    // Fresh random directions for this key. A direction s has s.r/|r| and s.q jointly bell-shaped,
    // so each one is drawn as two independent bell numbers (a, b): sign = sign(a), s.q = c1 a + perp b.
    const g = normals(90000 + i, 2 * D)
    let c = 0
    for (let j = 0; j < D; j++) c += (g[2 * j] >= 0 ? 1 : -1) * (c1 * g[2 * j] + perp * g[2 * j + 1])
    out.push({ truth: dot(qr, y) / D, rounded: sFull / D, corrected: (sLess + root * rn * c) / D })
  }
  return out
}

/** Slope of estimate against truth, through the origin. */
export function slopeThroughOrigin(xs: number[], ys: number[]) {
  let a = 0
  let b = 0
  for (let i = 0; i < xs.length; i++) {
    a += xs[i] * ys[i]
    b += xs[i] * xs[i]
  }
  return a / b
}
