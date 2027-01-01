// The running example for the story version of "Flash Attention".
// Every figure and every number in the prose comes from here, so they cannot
// disagree.
//
// Two kinds of numbers:
//  1. One row of attention, small enough to do by hand: the word "it" in
//     "The animal didn’t cross the street because it", scored against the eight
//     words so far. The scores and values are made up (illustrative), chosen
//     so the arithmetic can be checked. Eight scores in two blocks of four.
//  2. Sizes and speeds of a real GPU, from Dao et al. (2022), section 2.1:
//     an A100 has 40-80 GB of HBM at 1.5-2.0 TB/s and 192 KB of on-chip SRAM
//     in each of 108 streaming multiprocessors at about 19 TB/s. Everything
//     else is arithmetic on those numbers (bytes = elements x 2 for fp16).

// ---------------------------------------------------------------------------
// The row of 8 scores
// ---------------------------------------------------------------------------

export const TOKENS = ['The', 'animal', 'didn’t', 'cross', 'the', 'street', 'because', 'it'] as const
/** The scores of "it" against every word, already divided by the square root of the head size. */
export const SCORES = [1, 3, 0, 2, 1, 4, 2, 2]
/** One value vector (2 numbers) per word. */
export const VALUES: number[][] = [
  [0, 1],
  [3, 0],
  [1, 1],
  [0, 2],
  [1, 0],
  [0, 3],
  [2, 1],
  [1, 2],
]
export const BLOCK = 4
export const QUERY_ROW = 7

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return s.startsWith('-') && Number(s) === 0 ? s.slice(1) : s
}
export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

// ---------------------------------------------------------------------------
// Softmax, all at once and tile by tile
// ---------------------------------------------------------------------------

/** Softmax of a whole row in one go (the reference). */
export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp(x - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

export function weightedSum(weights: number[], values: number[][]): number[] {
  const d = values[0].length
  return Array.from({ length: d }, (_, k) => weights.reduce((s, w, i) => s + w * values[i][k], 0))
}

export type Tile = {
  /** Index of the first and one past the last score in this tile. */
  from: number
  to: number
  /** This tile on its own: its maximum, e^(score - maximum), the sum, and the unnormalised output. */
  localMax: number
  exps: number[]
  localSum: number
  localOut: number[]
  /** The running maximum, sum and output before and after this tile. */
  mBefore: number
  mAfter: number
  /** e^(old maximum - new maximum): what the old sum and output are multiplied by. 1 for the first tile. */
  scale: number
  lBefore: number
  oBefore: number[]
  lRescaled: number
  oRescaled: number[]
  lAfter: number
  oAfter: number[]
}

/**
 * Walk the row in tiles, keeping a running maximum m, running sum l and
 * running (unnormalised) output o, exactly as Algorithm 1 in Dao et al. does
 * for one row. Returns every tile's numbers and the final weights and output.
 */
export function onlineSoftmax(scores: number[], values: number[][], block: number) {
  const d = values[0].length
  let m = -Infinity
  let l = 0
  let o: number[] = new Array(d).fill(0)
  const tiles: Tile[] = []
  for (let from = 0; from < scores.length; from += block) {
    const to = Math.min(scores.length, from + block)
    const s = scores.slice(from, to)
    const localMax = Math.max(...s)
    const exps = s.map((x) => Math.exp(x - localMax))
    const localSum = exps.reduce((a, b) => a + b, 0)
    const localOut = Array.from({ length: d }, (_, k) => exps.reduce((a, e, i) => a + e * values[from + i][k], 0))
    const mNew = Math.max(m, localMax)
    const scale = m === -Infinity ? 0 : Math.exp(m - mNew)
    const lRescaled = l * scale
    const oRescaled = o.map((x) => x * scale)
    // The tile's own numbers are measured from its own maximum; move them to the new one.
    const tileScale = Math.exp(localMax - mNew)
    const lNew = lRescaled + localSum * tileScale
    const oNew = oRescaled.map((x, k) => x + localOut[k] * tileScale)
    tiles.push({
      from,
      to,
      localMax,
      exps,
      localSum,
      localOut,
      mBefore: m,
      mAfter: mNew,
      scale: m === -Infinity ? 1 : scale,
      lBefore: l,
      oBefore: o,
      lRescaled,
      oRescaled,
      lAfter: lNew,
      oAfter: oNew,
    })
    m = mNew
    l = lNew
    o = oNew
  }
  // Weight of every score, recovered from the tiles: e^(score - final maximum) / final sum.
  const weights = scores.map((x) => Math.exp(x - m) / l)
  const out = o.map((x) => x / l)
  return { tiles, m, l, o, weights, out }
}

/** The tempting wrong shortcut: softmax each tile on its own, then add the outputs. */
export function tileSoftmaxThenAdd(scores: number[], values: number[][], block: number) {
  const weights: number[] = []
  for (let from = 0; from < scores.length; from += block) {
    weights.push(...softmax(scores.slice(from, from + block)))
  }
  return { weights, out: weightedSum(weights, values) }
}

export const ONE_SHOT = softmax(SCORES)
export const ONE_SHOT_OUT = weightedSum(ONE_SHOT, VALUES)
export const ONLINE = onlineSoftmax(SCORES, VALUES, BLOCK)

// ---------------------------------------------------------------------------
// The GPU (Dao et al., 2022, section 2.1 and Figure 1)
// ---------------------------------------------------------------------------

export const SRAM_KB_PER_SM = 192
export const SM_COUNT = 108
/** About 20 MB in all (192 KB x 108 = 20,736 KB). */
export const SRAM_TOTAL_KB = SRAM_KB_PER_SM * SM_COUNT
export const SRAM_TBS = 19
export const HBM_TBS = 1.5
export const HBM_GB_LOW = 40
export const HBM_GB_HIGH = 80

/** Head size and bytes per number used for all the size arithmetic. */
export const HEAD_DIM = 64
export const BYTES = 2

// ---------------------------------------------------------------------------
// Sizes and trips for one head
// ---------------------------------------------------------------------------

export const matrixBytes = (n: number, bytes = BYTES) => n * n * bytes
/** An N x d matrix such as Q, K, V or the output. */
export const thinBytes = (n: number, d = HEAD_DIM, bytes = BYTES) => n * d * bytes

export function fmtBytes(b: number): string {
  if (b >= 1e12) return `${fmt(b / 1e12, b / 1e12 >= 10 ? 0 : 1)} TB`
  if (b >= 1e9) return `${fmt(b / 1e9, b / 1e9 >= 10 ? 0 : 1)} GB`
  if (b >= 1e6) return `${fmt(b / 1e6, b / 1e6 >= 10 ? 0 : 1)} MB`
  if (b >= 1e3) return `${fmt(b / 1e3, b / 1e3 >= 10 ? 0 : 1)} KB`
  return `${Math.round(b)} B`
}

/** Seconds to move `bytes` over the far-memory bus at the paper's 1.5 TB/s. */
export const busSeconds = (bytes: number) => bytes / (HBM_TBS * 1e12)

export function fmtTime(s: number): string {
  if (s >= 1e-3) return `${fmt(s * 1e3, s * 1e3 >= 10 ? 0 : 2)} ms`
  if (s >= 1e-6) return `${fmt(s * 1e6, s * 1e6 >= 10 ? 0 : 1)} µs`
  return `${fmt(s * 1e9, 0)} ns`
}

export type Trip = {
  id: number
  kind: 'read' | 'write' | 'compute'
  title: string
  detail: string
  bytes: number
}

/** The eight steps of standard attention (Algorithm 0 in the paper), for one head. */
export function standardSteps(n: number): Trip[] {
  const thin = thinBytes(n)
  const sq = matrixBytes(n)
  return [
    { id: 1, kind: 'read', title: 'Read Q and K', detail: 'from far memory to near memory', bytes: 2 * thin },
    { id: 2, kind: 'compute', title: 'Multiply: S = Q Kᵀ', detail: 'the scores, in near memory', bytes: 0 },
    { id: 3, kind: 'write', title: 'Write S', detail: 'the whole N × N grid, out to far memory', bytes: sq },
    { id: 4, kind: 'read', title: 'Read S back', detail: 'the whole grid again, to near memory', bytes: sq },
    { id: 5, kind: 'compute', title: 'Softmax: P = softmax(S)', detail: 'row by row, in near memory', bytes: 0 },
    { id: 6, kind: 'write', title: 'Write P', detail: 'another N × N grid, out to far memory', bytes: sq },
    { id: 7, kind: 'read', title: 'Read P and V', detail: 'the grid a third time, plus V', bytes: sq + thin },
    { id: 8, kind: 'write', title: 'Multiply: O = P V, write O', detail: 'the output, N × d, is small', bytes: thin },
  ]
}

/** Bytes of S and P that cross the bus in standard attention: write S, read S, write P, read P. */
export const standardGridTraffic = (n: number) => 4 * matrixBytes(n)

/**
 * Bytes crossing the bus in the tiled method for one head, loop order as in
 * the kernel in this post: each block of Q is read once, every block of K and
 * V is read once per block of Q, and O is written once. (Dao et al. loop the
 * other way round, which moves about the same amount.)
 */
export function tiledTraffic(n: number, block: number) {
  const passes = Math.ceil(n / block)
  return 2 * thinBytes(n) + passes * 2 * thinBytes(n)
}

/** A simplified count of what one tile keeps in near memory (bytes). */
export function tileFootprint(block: number, d = HEAD_DIM) {
  const q = block * d * 2
  const k = block * d * 2
  const v = block * d * 2
  const o = block * d * 4
  const s = block * block * 4
  const stats = block * 4 * 2
  return { q, k, v, o, s, stats, total: q + k + v + o + s + stats }
}

// ---------------------------------------------------------------------------
// What the paper reports (Dao et al., 2022)
// ---------------------------------------------------------------------------

/** Figure 2 (left): GPT-2 medium, sequence 1,024, head size 64, 16 heads, batch 64, A100, forward and backward. */
export const PROFILE = {
  gflops: { standard: 66.6, flash: 75.2 },
  hbmGB: { standard: 40.3, flash: 4.4 },
  ms: { standard: 41.7, flash: 7.3 },
}

export const LENGTHS = [1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072]
export const lenLabel = (n: number) => (n >= 1024 ? `${n / 1024}K` : String(n))
