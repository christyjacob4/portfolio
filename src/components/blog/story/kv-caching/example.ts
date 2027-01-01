// The running example for the story version of "KV Caching".
// Every figure and every number in the prose comes from here, so they cannot
// disagree.
//
// Two examples carry the post:
//  1. A toy attention head (head size 2) on the sentence "The cat sat" followed
//     by the words the model writes: "on", "the", "mat". The numbers are small
//     integers chosen so the arithmetic can be checked by hand, and the weights
//     are computed from them (nothing is drawn by hand). Illustrative: not a
//     trained model.
//  2. Llama 2 7B at 4,096 tokens (2.0 GB of cache), plus the 13B and 70B models
//     from the old post, for sizes.

export const TOKENS = ['The', 'cat', 'sat', 'on', 'the', 'mat'] as const
/** The prompt is the first three words; the model writes the rest. */
export const PROMPT_LEN = 3

// ---------------------------------------------------------------------------
// The toy head
// ---------------------------------------------------------------------------

/** One made-up embedding per position (position already mixed in). */
export const X: number[][] = [
  [1, 0, 1],
  [0, 2, 1],
  [1, 1, 0],
  [2, 0, 0],
  [0, 1, 1],
  [1, 2, 1],
]
/** The three learned matrices, 3 numbers in, 2 numbers out. */
export const WQ: number[][] = [
  [-1, 2],
  [-1, -1],
  [2, 1],
]
export const WK: number[][] = [
  [-1, -1],
  [1, 0],
  [2, 1],
]
export const WV: number[][] = [
  [1, 2],
  [2, 2],
  [1, 2],
]
export const D_HEAD = 2

export const matVec = (x: number[], W: number[][]) =>
  W[0].map((_, j) => x.reduce((s, xi, i) => s + xi * W[i][j], 0))
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

export const Q = X.map((x) => matVec(x, WQ))
export const K = X.map((x) => matVec(x, WK))
export const V = X.map((x) => matVec(x, WV))

export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp(x - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

/** Raw scores of token t (0-based) against tokens 0..t (the causal mask hides the rest). */
export const rawScores = (t: number) => K.slice(0, t + 1).map((k) => dot(Q[t], k))
export const scaledScores = (t: number) => rawScores(t).map((s) => s / Math.sqrt(D_HEAD))
/** Attention weights of token t over tokens 0..t. Sums to 1. */
export const weightsFor = (t: number) => softmax(scaledScores(t))
/** Attention output of token t: the weighted sum of values 0..t. */
export const outputFor = (t: number) => {
  const w = weightsFor(t)
  return [0, 1].map((d) => w.reduce((s, wi, j) => s + wi * V[j][d], 0))
}

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return s === '-0.00' ? '0.00' : s
}

// ---------------------------------------------------------------------------
// Counting work
// ---------------------------------------------------------------------------

/** Token passes without a cache, writing n tokens from a one-token start: 1 + 2 + ... + n. */
export const passesNoCache = (n: number) => (n * (n + 1)) / 2
/** With a cache: each token goes through the model once. */
export const passesCache = (n: number) => n

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

// ---------------------------------------------------------------------------
// Sizes
// ---------------------------------------------------------------------------

const GIB = 1024 ** 3

export type ModelShape = {
  id: string
  name: string
  layers: number
  /** Query heads. */
  heads: number
  /** Heads that have their own keys and values (equal to `heads` unless the model shares them). */
  kvHeads: number
  headSize: number
  /** Parameter count, for the weights (the "7B" in the name). */
  params: number
}

export const MODELS: ModelShape[] = [
  { id: '7b', name: 'Llama 2 7B', layers: 32, heads: 32, kvHeads: 32, headSize: 128, params: 7e9 },
  { id: '13b', name: 'Llama 2 13B', layers: 40, heads: 40, kvHeads: 40, headSize: 128, params: 13e9 },
  { id: '70b', name: 'Llama 2 70B', layers: 80, heads: 64, kvHeads: 8, headSize: 128, params: 70e9 },
]
export const M7B = MODELS[0]
export const M13B = MODELS[1]
export const M70B = MODELS[2]

/**
 * The old post's formula: 2 (K and V) x layers x heads x head size x length x batch x bytes,
 * in GB counted as 1,024^3 bytes (the old post's convention).
 */
export function cacheGB(
  layers: number,
  kvHeads: number,
  headSize: number,
  length: number,
  batch = 1,
  bytes = 2,
) {
  return (2 * layers * kvHeads * headSize * length * batch * bytes) / GIB
}
export const modelCacheGB = (m: ModelShape, length: number, batch = 1, bytes = 2) =>
  cacheGB(m.layers, m.kvHeads, m.headSize, length, batch, bytes)

/** Bytes of cache added by one token (all layers). */
export const bytesPerToken = (m: ModelShape, bytes = 2) =>
  2 * m.layers * m.kvHeads * m.headSize * bytes

/** Weights in fp16: 2 bytes per parameter. */
export const weightsGB = (m: ModelShape) => (m.params * 2) / GIB

export const GPU_GB = 80

export const fmtGB = (g: number) => {
  if (g >= 100) return `${Math.round(g)} GB`
  if (g >= 10) return `${g.toFixed(1)} GB`
  return `${g.toFixed(2).replace(/0$/, '')} GB`
}

/** How many users fit on the GPU after the weights, ignoring everything else. */
export const usersThatFit = (m: ModelShape, length: number, gpu = GPU_GB, bytes = 2) =>
  Math.floor((gpu - weightsGB(m)) / modelCacheGB(m, length, 1, bytes))
