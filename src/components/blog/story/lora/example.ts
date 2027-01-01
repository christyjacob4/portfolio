// The running example for the story version of "LoRA". Every figure and every
// number in the prose comes from here, so they cannot disagree.
//
// One real model (Llama-2-7B, whose shapes are public) gives the counts. One
// tiny 6 by 6 matrix gives something the reader can see whole. Both are the
// same idea at two sizes.

// ---------------------------------------------------------------------------
// Counting helpers
// ---------------------------------------------------------------------------

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

/** 1,234,567 -> "1.23M", 6.7e9 -> "6.74B". */
export function fmtShort(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e11 ? 0 : 2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return String(n)
}

/** Trainable numbers in one adapter on a d_out by d_in matrix: B (d_out x r) plus A (r x d_in). */
export const loraParams = (dOut: number, dIn: number, r: number) => r * (dOut + dIn)

// ---------------------------------------------------------------------------
// The weight matrix of the opening: 4,096 by 4,096
// ---------------------------------------------------------------------------

export const D = 4096
export const FULL_MATRIX = D * D // 16,777,216
export const DEFAULT_R = 8

// ---------------------------------------------------------------------------
// Llama-2-7B and LLaMA-65B shapes (public model cards / papers)
// ---------------------------------------------------------------------------

export type Arch = {
  name: string
  hidden: number
  layers: number
  ffn: number
  /** Width of the key and value projections (smaller than hidden when keys are shared). */
  kv: number
  vocab: number
}

export const LLAMA7: Arch = { name: 'Llama-2-7B', hidden: 4096, layers: 32, ffn: 11008, kv: 4096, vocab: 32000 }
export const LLAMA65: Arch = { name: 'LLaMA-65B', hidden: 8192, layers: 80, ffn: 22016, kv: 8192, vocab: 32000 }

export type Mod = 'q' | 'k' | 'v' | 'o' | 'gate' | 'up' | 'down'
export const MODS: Mod[] = ['q', 'k', 'v', 'o', 'gate', 'up', 'down']
export const ATTENTION: Mod[] = ['q', 'k', 'v', 'o']

/** (d_out, d_in) of each weight matrix in one block. */
export function modShape(a: Arch, m: Mod): [number, number] {
  switch (m) {
    case 'q':
    case 'o':
      return [a.hidden, a.hidden]
    case 'k':
    case 'v':
      return [a.kv, a.hidden]
    case 'gate':
    case 'up':
      return [a.ffn, a.hidden]
    case 'down':
      return [a.hidden, a.ffn]
  }
}

/** Every number in the model: embeddings, 7 matrices and 2 norms per block, final norm, output layer. */
export function totalParams(a: Arch): number {
  const perBlock = MODS.reduce((s, m) => {
    const [o, i] = modShape(a, m)
    return s + o * i
  }, 0) + 2 * a.hidden
  return 2 * a.vocab * a.hidden + a.layers * perBlock + a.hidden
}

/** Trainable numbers for an adapter of rank r on the chosen matrices, in every block. */
export function adapterParams(a: Arch, r: number, mods: Mod[]): number {
  return a.layers * mods.reduce((s, m) => {
    const [o, i] = modShape(a, m)
    return s + loraParams(o, i, r)
  }, 0)
}

export const L7_TOTAL = totalParams(LLAMA7) // 6,738,415,616
export const L7_ATTN_R16 = adapterParams(LLAMA7, 16, ATTENTION) // 16,777,216
export const L7_ALL_R16 = adapterParams(LLAMA7, 16, MODS) // 39,976,960
export const L65_TOTAL = totalParams(LLAMA65) // 65,285,660,672
export const L65_ALL_R16 = adapterParams(LLAMA65, 16, MODS) // 199,884,800

// ---------------------------------------------------------------------------
// Memory, in GB. Round model sizes (7 and 65 billion) as in the old post and
// the QLoRA paper. Weights, gradients and optimiser state only: activations
// come on top of every figure here.
// ---------------------------------------------------------------------------

export type Method = 'full' | 'lora' | 'qlora'
export type MemoryPart = { id: 'weights' | 'grads' | 'adam' | 'adapter' | 'quant'; label: string; gb: number }

/** NF4 with double quantisation: 4 bits plus 0.127 bits of constants per number. */
export const QLORA_BITS = 4 + 8 / 64 + 32 / (64 * 256)

export function memory(method: Method, billions: number, adapter: number): MemoryPart[] {
  const N = billions * 1e9
  if (method === 'full') {
    return [
      { id: 'weights', label: 'Weights (16-bit)', gb: (2 * N) / 1e9 },
      { id: 'grads', label: 'Gradients (16-bit)', gb: (2 * N) / 1e9 },
      { id: 'adam', label: 'Adam state (2 x 32-bit)', gb: (8 * N) / 1e9 },
    ]
  }
  const base: MemoryPart =
    method === 'lora'
      ? { id: 'weights', label: 'Frozen weights (16-bit)', gb: (2 * N) / 1e9 }
      : { id: 'quant', label: 'Frozen weights (4-bit)', gb: (N * QLORA_BITS) / 8 / 1e9 }
  return [
    base,
    { id: 'adapter', label: 'Adapter (16-bit)', gb: (2 * adapter) / 1e9 },
    { id: 'grads', label: 'Adapter gradients', gb: (2 * adapter) / 1e9 },
    { id: 'adam', label: 'Adapter Adam state', gb: (8 * adapter) / 1e9 },
  ]
}
export const sumGb = (parts: MemoryPart[]) => parts.reduce((s, p) => s + p.gb, 0)

// ---------------------------------------------------------------------------
// The tiny 6 by 6 example (Acts 2, 8). Whole numbers, so every cell can be checked.
// ---------------------------------------------------------------------------

export const N6 = 6

/** A frozen "pretrained" matrix (illustrative whole numbers). */
export const W6 = [
  [3, 1, 4, 1, 5, 9],
  [2, 6, 5, 3, 5, 8],
  [9, 7, 9, 3, 2, 3],
  [8, 4, 6, 2, 6, 4],
  [3, 3, 8, 3, 2, 7],
  [9, 5, 0, 2, 8, 8],
]
/** The two thin matrices of the tiny adapter, rank 2. */
export const B6 = [
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
  [0, -1],
  [1, -1],
]
export const A6 = [
  [1, 0, 1, 0, -1, 1],
  [0, 1, 0, 1, 1, -1],
]
export const R6 = 2
export const ALPHA6 = 4
/** alpha / r = 2. */
export const SCALE6 = ALPHA6 / R6

export function matmul(a: number[][], b: number[][]): number[][] {
  return a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)))
}
/** The update B A (6 by 6, rank 2). */
export const DELTA6 = matmul(B6, A6)
/** The merged matrix W + (alpha / r) B A. */
export const MERGED6 = W6.map((row, i) => row.map((w, j) => w + SCALE6 * DELTA6[i][j]))

/** Rank by Gaussian elimination (exact for small whole-number matrices). */
export function rankOf(m: number[][]): number {
  const a = m.map((r) => r.slice())
  let rank = 0
  const rows = a.length
  const cols = a[0].length
  for (let c = 0; c < cols && rank < rows; c++) {
    let p = rank
    for (let r = rank + 1; r < rows; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-9) continue
    ;[a[rank], a[p]] = [a[p], a[rank]]
    for (let r = 0; r < rows; r++) {
      if (r === rank) continue
      const f = a[r][c] / a[rank][c]
      for (let k = c; k < cols; k++) a[r][k] -= f * a[rank][k]
    }
    rank++
  }
  return rank
}

// ---------------------------------------------------------------------------
// Act 2's four grids
// ---------------------------------------------------------------------------

const col1 = [1, 2, 3, 3, 2, 1]
const row1 = [3, 1, 2, 2, 1, 3]
/** One column times one row: rank 1, every cell non-zero. */
export const GRID_RANK1 = col1.map((u) => row1.map((v) => u * v))
const col2 = [1, 0, 2, 0, 1, 2]
const row2 = [0, 2, 0, 3, 0, 1]
/** Two such layers added: rank 2. */
export const GRID_RANK2 = GRID_RANK1.map((r, i) => r.map((x, j) => x + col2[i] * row2[j]))
/** Whole numbers with no pattern (fixed): rank 6. */
export const GRID_NOISE = [
  [7, 2, 9, 1, 5, 3],
  [4, 8, 0, 6, 2, 9],
  [1, 5, 7, 3, 8, 0],
  [9, 0, 4, 8, 1, 6],
  [2, 6, 3, 9, 4, 7],
  [5, 1, 8, 0, 7, 2],
]
/** The identity: mostly zeros, yet full rank. */
export const GRID_IDENTITY = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (i === j ? 1 : 0)))

/** The rank-1 layers used by the "add layers" figure. */
export const LAYERS = [
  { col: col1, row: row1 },
  { col: col2, row: row2 },
]

// ---------------------------------------------------------------------------
// The evidence (Hu et al. 2021, GPT-3 175B). Copied from the paper's tables.
// ---------------------------------------------------------------------------

export const RANKS = [1, 2, 4, 8, 64] as const
/** Table 6: validation accuracy by rank. */
export const TABLE6: Record<'wikisql' | 'multinli', Record<string, number[]>> = {
  wikisql: {
    'Wq': [68.8, 69.6, 70.5, 70.4, 70.0],
    'Wq, Wv': [73.4, 73.3, 73.7, 73.8, 73.5],
    'Wq, Wk, Wv, Wo': [74.1, 73.7, 74.0, 74.0, 73.9],
  },
  multinli: {
    'Wq': [90.7, 90.9, 91.1, 90.7, 90.7],
    'Wq, Wv': [91.3, 91.4, 91.3, 91.6, 91.4],
    'Wq, Wk, Wv, Wo': [91.2, 91.7, 91.7, 91.5, 91.4],
  },
}
export const NOISE = { wikisql: 0.5, multinli: 0.1 }

/** Table 5: the same 18M trainable numbers spread over different matrices. */
export const TABLE5 = [
  { types: 'Wq', rank: 8, wikisql: 70.4, multinli: 91.0 },
  { types: 'Wk', rank: 8, wikisql: 70.0, multinli: 90.8 },
  { types: 'Wv', rank: 8, wikisql: 73.0, multinli: 91.0 },
  { types: 'Wo', rank: 8, wikisql: 73.2, multinli: 91.3 },
  { types: 'Wq, Wk', rank: 4, wikisql: 71.4, multinli: 91.3 },
  { types: 'Wq, Wv', rank: 4, wikisql: 73.7, multinli: 91.3 },
  { types: 'Wq, Wk, Wv, Wo', rank: 2, wikisql: 73.7, multinli: 91.7 },
]

// ---------------------------------------------------------------------------
// NF4 (QLoRA): the 16 levels, built the way the paper builds them.
// ---------------------------------------------------------------------------

export const NF4: number[] = [
  -1.0, -0.6962, -0.5251, -0.3949, -0.2844, -0.1848, -0.0911, 0.0, 0.0796, 0.1609, 0.2461, 0.3379, 0.4407,
  0.5626, 0.723, 1.0,
]
/** Sixteen evenly spaced levels, for comparison (plain 4-bit integers scaled to [-1, 1]). */
export const INT4: number[] = Array.from({ length: 16 }, (_, i) => -1 + (2 * i) / 15)

/** Eight made-up weights standing in for one block (a real block has 64). */
export const BLOCK = [0.021, -0.034, 0.008, 0.051, -0.012, 0.0, -0.047, 0.027]

export function nearest(levels: number[], x: number): number {
  let best = 0
  for (let i = 1; i < levels.length; i++) if (Math.abs(levels[i] - x) < Math.abs(levels[best] - x)) best = i
  return best
}

// Seeded random numbers are shared by all posts.
export { rng, normals } from '@/components/story/seeded'
