// The running example for the story version of "Model Quantization".
// Every figure and every number in the prose comes from here, so they cannot
// disagree.
//
//  1. One row of eight made-up weights (ROW), and the same row with one weight
//     replaced by an outlier (ROW_OUT). It is quantised to 4 bits by hand in
//     Acts 3 and 4 and again in Act 7.
//  2. A layer of three weights and four made-up inputs (the GPTQ toy, Act 6).
//  3. Model sizes: 7 billion weights at 32, 16, 8 and 4 bits (28, 14, 7, 3.5 GB).
//
// All of it is made up to show the idea. Perplexity numbers are not: they are
// from Table 4 of the AWQ paper (Lin et al., 2023).

// ---------------------------------------------------------------------------
// Memory
// ---------------------------------------------------------------------------

/** Gigabytes (10^9 bytes) for `billions` of weights at `bits` bits each. */
export const gb = (billions: number, bits: number) => (billions * bits) / 8

export const MODELS = [
  { id: '7', b: 7, name: '7B', note: 'Llama 2 7B' },
  { id: '13', b: 13, name: '13B', note: 'Llama 2 13B' },
  { id: '70', b: 70, name: '70B', note: 'Llama 2 70B' },
  { id: '175', b: 175, name: '175B', note: 'GPT-3' },
] as const

export const BIT_CHOICES = [32, 16, 8, 4, 3, 2] as const

/** Memory of some common cards, in GB (the manufacturers' figures). */
export const DEVICES = [
  { id: 'rtx3060', gb: 12, name: 'RTX 3060' },
  { id: 'rtx4090', gb: 24, name: 'RTX 4090' },
  { id: 'a6000', gb: 48, name: 'RTX A6000' },
  { id: 'a100', gb: 80, name: 'A100' },
] as const

export const fmtGB = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x)))

/** Bits per weight once each group of `group` weights also stores one 16-bit scale. */
export const bitsWithScales = (bits: number, group: number, scaleBits = 16) => bits + scaleBits / group

// ---------------------------------------------------------------------------
// Number formats
// ---------------------------------------------------------------------------

export type FloatFormat = { id: string; name: string; exp: number; man: number }
export const FP32: FloatFormat = { id: 'fp32', name: 'FP32', exp: 8, man: 23 }
export const FP16: FloatFormat = { id: 'fp16', name: 'FP16', exp: 5, man: 10 }
export const BF16: FloatFormat = { id: 'bf16', name: 'BF16', exp: 8, man: 7 }

/** What a bit pattern means in a floating-point format. */
export function decodeFloat(bits: number[], f: FloatFormat): { value: number; kind: 'normal' | 'subnormal' | 'zero' | 'inf' | 'nan' } {
  const sign = bits[0] ? -1 : 1
  let e = 0
  for (let i = 0; i < f.exp; i++) e = e * 2 + bits[1 + i]
  let m = 0
  for (let i = 0; i < f.man; i++) m = m * 2 + bits[1 + f.exp + i]
  const bias = 2 ** (f.exp - 1) - 1
  const emax = 2 ** f.exp - 1
  if (e === emax) return m === 0 ? { value: sign * Infinity, kind: 'inf' } : { value: NaN, kind: 'nan' }
  if (e === 0) {
    if (m === 0) return { value: sign * 0, kind: 'zero' }
    return { value: sign * 2 ** (1 - bias) * (m / 2 ** f.man), kind: 'subnormal' }
  }
  return { value: sign * 2 ** (e - bias) * (1 + m / 2 ** f.man), kind: 'normal' }
}

/** The nearest pattern to `x` (round to nearest, ties to even) for a format. */
export function encodeFloat(x: number, f: FloatFormat): number[] {
  const n = 1 + f.exp + f.man
  const patterns = (pos: number) => {
    const out: number[] = []
    let v = pos
    for (let i = n - 1; i >= 0; i--) {
      out[i] = v % 2
      v = Math.floor(v / 2)
    }
    return out
  }
  const sign = x < 0 || Object.is(x, -0) ? 1 : 0
  const a = Math.abs(x)
  // The non-negative finite patterns are ordered by value, so binary-search them.
  const val = (p: number) => decodeFloat(patterns(p), f).value
  const last = 2 ** (f.exp + f.man) - 2 ** f.man - 1 // the biggest finite pattern
  let lo = 0
  let hi = last
  if (a >= val(last)) {
    const p = patterns(last)
    p[0] = sign
    return p
  }
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (val(mid) <= a) lo = mid
    else hi = mid
  }
  const dl = a - val(lo)
  const dh = val(hi) - a
  const pick = dl < dh ? lo : dh < dl ? hi : lo % 2 === 0 ? lo : hi
  const p = patterns(pick)
  p[0] = sign
  return p
}

export const FLOAT_TABLE = [FP32, FP16, BF16].map((f) => {
  const bias = 2 ** (f.exp - 1) - 1
  const emax = 2 ** f.exp - 2 - bias
  return {
    ...f,
    bits: 1 + f.exp + f.man,
    maxValue: 2 ** emax * (2 - 2 ** -f.man),
    /** The gap between neighbouring numbers just above 1. */
    stepAtOne: 2 ** -f.man,
  }
})

// ---------------------------------------------------------------------------
// The running row
// ---------------------------------------------------------------------------

/** Eight made-up weights. */
export const ROW = [0.42, -0.17, 0.81, -0.55, 0.06, 0.33, -0.74, 0.21]
export const OUTLIER_AT = 2
export const OUTLIER = 6.0
/** The same row with one weight replaced by an outlier. */
export const ROW_OUT = ROW.map((w, i) => (i === OUTLIER_AT ? OUTLIER : w))

export const levelRange = (bits: number) => ({ lo: -(2 ** (bits - 1)), hi: 2 ** (bits - 1) - 1 })

/** The symmetric scale: the largest size divided by the largest positive integer. */
export const absmaxScale = (row: number[], bits: number) =>
  Math.max(...row.map(Math.abs)) / levelRange(bits).hi

export type Quantised = { ints: number[]; back: number[]; err: number[]; sse: number; maxErr: number }

/** Round each weight to the nearest multiple of s, clamped to the integers a `bits`-bit signed number holds. */
export function quantise(row: number[], s: number, bits = 4): Quantised {
  const { lo, hi } = levelRange(bits)
  const ints = row.map((w) => Math.min(hi, Math.max(lo, Math.round(w / s))))
  const back = ints.map((q) => q * s)
  const err = back.map((b, i) => b - row[i])
  return {
    ints,
    back,
    err,
    sse: err.reduce((a, e) => a + e * e, 0),
    maxErr: Math.max(...err.map(Math.abs)),
  }
}

/** The scale (step) with the least total squared error, by brute-force search. */
export function bestScale(row: number[], bits = 4): number {
  const top = Math.max(...row.map(Math.abs))
  const hi = levelRange(bits).hi
  let best = top / hi
  let bestE = Infinity
  for (let k = 1; k <= 1200; k++) {
    const s = (top * (k / 1000)) / hi
    const e = quantise(row, s, bits).sse
    if (e < bestE - 1e-12) {
      bestE = e
      best = s
    }
  }
  return best
}

/** Levels a scale gives: the integers lo..hi times s. */
export const levelsFor = (s: number, bits: number) => {
  const { lo, hi } = levelRange(bits)
  return Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) * s)
}

/** Quantise with a separate absmax scale for each consecutive group of `size` weights. */
export function quantiseGroups(row: number[], size: number, bits = 4) {
  const groups: { start: number; end: number; s: number }[] = []
  const back: number[] = []
  const ints: number[] = []
  for (let i = 0; i < row.length; i += size) {
    const part = row.slice(i, i + size)
    const s = absmaxScale(part, bits)
    const q = quantise(part, s, bits)
    groups.push({ start: i, end: i + part.length, s })
    back.push(...q.back)
    ints.push(...q.ints)
  }
  const err = back.map((b, i) => b - row[i])
  return { groups, ints, back, err, sse: err.reduce((a, e) => a + e * e, 0) }
}

/** All-positive numbers for the zero-point figure (think of values after a ReLU). */
export const POSITIVE_ROW = [0.31, 0.52, 0.47, 0.88, 0.95, 0.66, 1.1, 0.74]

/** Inputs for the "errors add up" figure: typical, mixed in sign. */
export const INPUTS = [0.9, -0.4, 0.7, -1.0, 0.5, 0.8, -0.6, 0.3]

// ---------------------------------------------------------------------------
// A longer row, for choosing the range (Act 4)
// ---------------------------------------------------------------------------

export { normals, rng } from '@/components/story/seeded'
import { normals } from '@/components/story/seeded'

/** 128 made-up weights with a bell-shaped spread of 0.05, plus two outliers. */
export const LONG_ROW: number[] = (() => {
  const w = normals(1, 128).map((x) => x * 0.05)
  w[37] = 0.4
  w[90] = -0.33
  return w
})()

/** Mean squared error of rounding `row` to `bits` bits when the grid reaches out to ±`clip`. */
export function mseForClip(row: number[], clip: number, bits = 4): number {
  const { lo, hi } = levelRange(bits)
  const s = clip / hi
  let e = 0
  for (const x of row) {
    const q = Math.min(hi, Math.max(lo, Math.round(x / s))) * s
    e += (q - x) ** 2
  }
  return e / row.length
}

export const LONG_MAX = Math.max(...LONG_ROW.map(Math.abs))
export const LONG_BEST_CLIP = (() => {
  let best = LONG_MAX
  let be = Infinity
  for (let c = 0.02; c <= LONG_MAX + 1e-9; c += 0.001) {
    const e = mseForClip(LONG_ROW, c)
    if (e < be) {
      be = e
      best = c
    }
  }
  return Math.round(best * 1000) / 1000
})()

// ---------------------------------------------------------------------------
// Error against bits on a bell-shaped row (the edge case)
// ---------------------------------------------------------------------------

const BELL = normals(99, 4096)
/** Mean squared error of 4,096 bell-shaped weights (spread 1) rounded to `bits` bits, one scale per 128. */
export function mseAtBits(bits: number, group = 128): number {
  let tot = 0
  for (let i = 0; i < BELL.length; i += group) {
    const blk = BELL.slice(i, i + group)
    const s = absmaxScale(blk, bits)
    tot += quantise(blk, s, bits).sse
  }
  return tot / BELL.length
}

// ---------------------------------------------------------------------------
// Perplexity: Table 4 of Lin et al. 2023 (AWQ), WikiText-2, group size 128
// ---------------------------------------------------------------------------

export type PplModel = {
  id: string
  name: string
  fp16: number
  rows: { bits: 4 | 3; rtn: number; gptq: number; awq: number }[]
}
export const PPL: PplModel[] = [
  {
    id: 'llama2-7b',
    name: 'Llama 2 7B',
    fp16: 5.47,
    rows: [
      { bits: 4, rtn: 5.73, gptq: 5.69, awq: 5.6 },
      { bits: 3, rtn: 6.66, gptq: 6.43, awq: 6.24 },
    ],
  },
  {
    id: 'llama-7b',
    name: 'LLaMA 7B',
    fp16: 5.68,
    rows: [
      { bits: 4, rtn: 5.96, gptq: 6.22, awq: 5.78 },
      { bits: 3, rtn: 7.01, gptq: 8.81, awq: 6.35 },
    ],
  },
]

// ---------------------------------------------------------------------------
// The GPTQ toy (Act 6): three weights, four inputs, a grid of step 0.25
// ---------------------------------------------------------------------------

export const TOY_W = [0.62, 0.36, -0.3]
export const TOY_X = [
  [1, 1, 0],
  [2, 1, 1],
  [1, 2, -1],
  [0, 0, 1],
]
export const TOY_STEP = 0.25
export const toyRound = (w: number) => Math.round(w / TOY_STEP) * TOY_STEP

export const toyOut = (w: number[]) => TOY_X.map((r) => r.reduce((a, x, i) => a + x * w[i], 0))
export const toyErr = (w: number[]) => {
  const y = toyOut(TOY_W)
  return toyOut(w).reduce((a, v, i) => a + (v - y[i]) ** 2, 0)
}

function invert(M: number[][]): number[][] {
  const n = M.length
  const A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let i = 0; i < n; i++) {
    let p = i
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r
    ;[A[i], A[p]] = [A[p], A[i]]
    const d = A[i][i]
    for (let j = 0; j < 2 * n; j++) A[i][j] /= d
    for (let r = 0; r < n; r++)
      if (r !== i) {
        const f = A[r][i]
        for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[i][j]
      }
  }
  return A.map((r) => r.slice(n))
}

/**
 * GPTQ on the toy layer, one weight at a time, left to right. After rounding
 * weight j the error is repaid by the weights not yet rounded, using the
 * inverse of H = X^T X restricted to them. Returns the weights after each
 * round-and-repay step.
 */
export function toyGptq() {
  const n = TOY_W.length
  const H = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => TOY_X.reduce((a, r) => a + r[i] * r[j], 0)),
  )
  const cur = [...TOY_W]
  let idx = [...Array(n).keys()]
  const afterRound: number[][] = []
  const afterRepay: number[][] = []
  for (let k = 0; k < n; k++) {
    const Hi = invert(idx.map((i) => idx.map((j) => H[i][j])))
    const j = idx[0]
    const q = toyRound(cur[j])
    const err = cur[j] - q
    cur[j] = q
    afterRound.push([...cur])
    for (let m = 1; m < idx.length; m++) cur[idx[m]] -= (err / Hi[0][0]) * Hi[0][m]
    afterRepay.push([...cur])
    idx = idx.slice(1)
  }
  return { afterRound, afterRepay, final: [...cur] }
}
export const TOY_GPTQ = toyGptq()
export const TOY_RTN = TOY_W.map(toyRound)

/** Best values for the two free weights once weight 1 is rounded (least output error). */
export const TOY_REPAID = TOY_GPTQ.afterRepay[0]

// ---------------------------------------------------------------------------
// AWQ toy (Act 7): the running row, with one input that is much larger
// ---------------------------------------------------------------------------

export const AWQ_X = [0.9, -0.5, 0.3, -1.0, 30, 0.7, -0.4, 0.6]
export const AWQ_CHANNEL = 4

/** Quantise the row after scaling channel `c` up by `f`, read back in original units, and the error in the layer's output. */
export function awqTry(f: number, bits = 4, c = AWQ_CHANNEL, row = ROW, x = AWQ_X) {
  const scaled = row.map((w, i) => (i === c ? w * f : w))
  const xs = x.map((v, i) => (i === c ? v / f : v))
  const s = absmaxScale(scaled, bits)
  const q = quantise(scaled, s, bits)
  const back = q.back.map((b, i) => (i === c ? b / f : b))
  const err = back.map((b, i) => b - row[i])
  const contrib = err.map((e, i) => e * x[i])
  return {
    s,
    scaled,
    xs,
    ints: q.ints,
    back,
    err,
    contrib,
    out: row.reduce((a, w, i) => a + w * x[i], 0),
    outErr: contrib.reduce((a, v) => a + v, 0),
    /** Largest error the busy channel can have, in its original units. */
    bound: s / 2 / f,
  }
}

// ---------------------------------------------------------------------------
// GGUF block types: bits per weight from the block layout
// ---------------------------------------------------------------------------

export type GgufType = {
  id: string
  bits: number
  /** Bits per weight spent on scales and minimums (of all kinds). */
  extra: number
  note: string
}
// Q4_0, Q8_0: blocks of 32 weights with one 16-bit scale. K types: super-blocks
// of 256 weights (llama.cpp pull request 1684).
export const GGUF: GgufType[] = [
  { id: 'Q2_K', bits: 2, extra: (16 * (4 + 4) + 2 * 16) / 256, note: '16 blocks of 16, 4-bit scale and minimum each' },
  { id: 'Q3_K', bits: 3, extra: (16 * 6 + 16) / 256, note: '16 blocks of 16, 6-bit scale each' },
  { id: 'Q4_0', bits: 4, extra: 16 / 32, note: 'blocks of 32, one 16-bit scale' },
  { id: 'Q4_K', bits: 4, extra: (8 * (6 + 6) + 2 * 16) / 256, note: '8 blocks of 32, 6-bit scale and minimum each' },
  { id: 'Q5_K', bits: 5, extra: (8 * (6 + 6) + 2 * 16) / 256, note: '8 blocks of 32, 6-bit scale and minimum each' },
  { id: 'Q6_K', bits: 6, extra: (16 * 8 + 16) / 256, note: '16 blocks of 16, 8-bit scale each' },
  { id: 'Q8_0', bits: 8, extra: 16 / 32, note: 'blocks of 32, one 16-bit scale' },
]

// ---------------------------------------------------------------------------
// NF4: the sixteen levels (as in the LoRA post)
// ---------------------------------------------------------------------------

export const NF4 = [
  -1.0, -0.6962, -0.5251, -0.3949, -0.2844, -0.1848, -0.0911, 0.0, 0.0796, 0.1609, 0.2461, 0.3379, 0.4407, 0.5626,
  0.723, 1.0,
]

export const f2 = (x: number) => (Object.is(x, -0) || Math.abs(x) < 0.0005 ? '0' : x.toFixed(2))
export const f3 = (x: number) => (Object.is(x, -0) || Math.abs(x) < 0.00005 ? '0' : x.toFixed(3))
/** A signed number with a real minus sign. */
export const sgn = (s: string) => s.replace('-', '−')
