// The running example for the story version of "TurboQuant".
// Every figure and every number in the prose comes from here, so they cannot
// disagree.
//
// One key vector of a head (128 numbers) and one query. The key has the shape
// real ones have: a few large coordinates and many small ones. Made up, but
// fixed: the numbers are computed, never typed in.
//
// Units: "z-units". A vector is scaled so that its squared length is 128, so a
// perfectly even vector has every coordinate at +1 or -1. The real length of
// the key is stored separately (the paper stores it in floating point).

import { normals } from '../../../story/seeded'
import {
  bellLevels,
  dot,
  evenLevels,
  gaussianMatrix,
  matTVec,
  matVec,
  randomRotation,
  signEstimate,
  signsOf,
  snapAll,
  sumSq,
} from './math'

export const D = 128
/** Seeds, one per random object, so nothing depends on the order things run in. */
export const SEED = { key: 11, query: 23, rot: 39, rot2: 6, rot3: 7, proj: 31 }

const scaleTo = (v: number[], len2 = D) => {
  const f = Math.sqrt(len2 / sumSq(v))
  return v.map((x) => x * f)
}

// ---------------------------------------------------------------------------
// The running key: three big coordinates, the rest small
// ---------------------------------------------------------------------------

export const SPIKES: Record<number, number> = { 17: 7.6, 58: -6.9, 101: 3.9 }

function makeSpiky(seed: number, spikes: Record<number, number>, smallSpread = 0.24) {
  const small = normals(seed, D).map((x) => x * smallSpread)
  const v = small.map((x, i) => (i in spikes ? spikes[i] : x))
  return scaleTo(v)
}
/** The running key, in z-units. */
export const KEY = makeSpiky(SEED.key, SPIKES)

/** Three more vectors for the "does it work for every vector" figure. */
export const VECTORS = [
  { id: 'spiky', label: 'Three big numbers', values: KEY },
  { id: 'one', label: 'One huge number', values: makeSpiky(41, { 90: 11 }, 0.2) },
  {
    id: 'blocks',
    label: 'A block of large numbers',
    values: scaleTo(normals(43, D).map((x, i) => (i >= 40 && i < 56 ? 3 * x + 2.5 : 0.12 * x))),
  },
  {
    id: 'even',
    label: 'Already even',
    values: scaleTo(normals(47, D).map((x) => Math.sign(x) * (0.8 + 0.2 * Math.abs(x)))),
  },
] as const

/** The running query: a dense vector, chosen to point about 55% the way towards the key. */
export const QUERY = (() => {
  const n = normals(SEED.query, D)
  const k = KEY
  const kk = sumSq(k)
  // remove the part of n along k, then mix
  const p = dot(n, k) / kk
  const perp = n.map((x, i) => x - p * k[i])
  const perpN = Math.sqrt(sumSq(perp) / D)
  const kn = Math.sqrt(kk / D)
  const mix = perp.map((x, i) => 0.55 * (k[i] / kn) + 0.835 * (x / perpN))
  return scaleTo(mix)
})()

/** The score: the dot product divided by 128, so a perfect match is 1. */
export const score = (a: ArrayLike<number>, b: ArrayLike<number>) => dot(a, b) / D
export const TRUE_SCORE = score(QUERY, KEY)

// ---------------------------------------------------------------------------
// The machine, applied to the running key
// ---------------------------------------------------------------------------

let rotCache: Record<number, Float64Array> = {}
export const rotation = (seed: number = SEED.rot) => (rotCache[seed] ??= randomRotation(D, seed))

/** Rotate a z-vector. Length and dot products are unchanged. */
export const rotate = (v: ArrayLike<number>, seed: number = SEED.rot) => matVec(rotation(seed), v)
export const unrotate = (v: ArrayLike<number>, seed: number = SEED.rot) => matTVec(rotation(seed), v)

/** The fixed best levels for a bell curve: the same for every vector. */
export { bellLevels, evenLevels }

/** The grid ordinary quantisation would fit to this particular vector: evenly spaced, out to its largest number. */
export const fitToVector = (v: ArrayLike<number>, bits: number) => {
  let m = 0
  for (let i = 0; i < v.length; i++) m = Math.max(m, Math.abs(v[i]))
  return evenLevels(bits, m)
}

/** Squared error as a share of the vector's squared length. */
export const relError = (v: ArrayLike<number>, vhat: ArrayLike<number>) => {
  let e = 0
  for (let i = 0; i < v.length; i++) e += (v[i] - vhat[i]) ** 2
  return e / sumSq(v)
}

export type Compressed = {
  bits: number
  rotated: Float64Array
  idx: Int16Array
  levels: number[]
  /** the rotated, snapped vector */
  snapped: Float64Array
  /** what comes back in the original frame after Stage 1 alone */
  rounded: Float64Array
  /** what is left over, in the original frame */
  residual: Float64Array
  residualRotated: Float64Array
  signs: Int8Array
  rNorm: number
}

/** Stage 1 (rotate, snap) and the leftover, for any z-vector. `bits` is what Stage 1 gets. */
export function compress(v: ArrayLike<number>, bits: number, seed: number = SEED.rot): Compressed {
  const rotated = rotate(v, seed)
  const levels = bellLevels(bits)
  const { idx, out } = snapAll(rotated, levels)
  const rounded = unrotate(out, seed)
  const residual = Float64Array.from(Array.from(v as ArrayLike<number>, (x, i) => x - rounded[i]))
  const residualRotated = Float64Array.from(rotated, (x, i) => x - out[i])
  const S = projection()
  const signs = signsOf(matVec(S, residualRotated))
  return {
    bits,
    rotated,
    idx,
    levels,
    snapped: out,
    rounded,
    residual,
    residualRotated,
    signs,
    rNorm: Math.sqrt(sumSq(residualRotated)),
  }
}

let projCache: Float64Array | null = null
/** The random directions for the sign step (one matrix, shared by every vector). */
export const projection = () => (projCache ??= gaussianMatrix(D, SEED.proj))

/** The corrected estimate of <query, vector> from Stage 1 plus signs, in score units. */
export function correctedScore(c: Compressed, q: ArrayLike<number>, seed: number = SEED.rot) {
  const qr = rotate(q, seed)
  const Sq = matVec(projection(), qr)
  const base = dot(qr, c.snapped)
  const corr = signEstimate(projection(), Sq, c.signs, c.rNorm, D)
  return (base + corr) / D
}
export const roundedScore = (c: Compressed, q: ArrayLike<number>, seed: number = SEED.rot) =>
  dot(rotate(q, seed), c.snapped) / D

/** The full stored-then-read-back key: Stage 1 plus the sign correction, in the original frame. */
export function reconstruct(c: Compressed, seed: number = SEED.rot) {
  const S = projection()
  const corr = matTVec(S, c.signs)
  const f = (Math.sqrt(Math.PI / 2) / D) * c.rNorm
  const back = Float64Array.from(corr, (x) => x * f)
  const unrot = unrotate(back, seed)
  return Float64Array.from(c.rounded, (x, i) => x + unrot[i])
}

// ---------------------------------------------------------------------------
// Sizes: Llama 3.1 8B, from the KV caching post's formula
// ---------------------------------------------------------------------------

export const LLAMA31_8B = { layers: 32, queryHeads: 32, kvHeads: 8, headSize: 128, params: 8.03e9 }
const GIB = 1024 ** 3
/** Bytes per token of cache at 16 bits: 2 x 32 x 8 x 128 x 2 = 131,072. */
export const bytesPerToken = (bitsPerNumber = 16) =>
  (2 * LLAMA31_8B.layers * LLAMA31_8B.kvHeads * LLAMA31_8B.headSize * bitsPerNumber) / 8
export const cacheGB = (tokens: number, users = 1, bitsPerNumber = 16) =>
  (bytesPerToken(bitsPerNumber) * tokens * users) / GIB
/** Weights at 2 bytes each, 1 GB = 1,024^3 bytes, as in the KV caching post. */
export const WEIGHTS_GB = (LLAMA31_8B.params * 2) / GIB

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return s === '-0.00' ? '0.00' : s
}
export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`
export const fmtGB = (g: number) => {
  if (g >= 100) return `${Math.round(g)} GB`
  if (g >= 10) return `${g.toFixed(1)} GB`
  return `${g.toFixed(1)} GB`
}
