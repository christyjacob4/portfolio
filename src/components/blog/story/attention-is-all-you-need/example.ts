// The running example for the story version of "Attention Is All You Need".
// Every figure in the post uses these words and numbers, so the reader builds
// one picture. Weights for the full sentence are illustrative (drawn by hand),
// and the hand-computation vectors are small made-up numbers chosen so the
// arithmetic can be checked. Both are labelled in the captions.

export const TIRED = 'The animal didn’t cross the street because it was too tired'.split(' ')
export const WIDE = 'The animal didn’t cross the street because it was too wide'.split(' ')
export const IT_INDEX = 7
export const ANIMAL_INDEX = 1
export const STREET_INDEX = 5

/** The shortened sentence most figures use. */
export const SHORT = ['The', 'animal', 'was', 'too', 'tired']

// ---------------------------------------------------------------------------
// Illustrative weights from "it" over the full sentence (sum to 1).
// ---------------------------------------------------------------------------

//                      The  animal didn't cross the  street because it   was  too  tired/wide
export const IT_WEIGHTS_TIRED = [0.02, 0.52, 0.02, 0.03, 0.02, 0.09, 0.04, 0.06, 0.04, 0.02, 0.14]
export const IT_WEIGHTS_WIDE = [0.02, 0.1, 0.02, 0.04, 0.03, 0.47, 0.04, 0.06, 0.04, 0.03, 0.15]

// ---------------------------------------------------------------------------
// Hand computation: four words, three numbers each.
// ---------------------------------------------------------------------------

export const HAND_TOKENS = ['animal', 'street', 'it', 'tired'] as const
export type HandToken = (typeof HAND_TOKENS)[number]
export const HAND_QUERY: HandToken = 'it'

/** Made-up embeddings (Act 2 step 1, and Act 3's single-vector attention). */
export const EMBED: Record<HandToken, number[]> = {
  animal: [2, 0, 1],
  street: [0, 2, 1],
  it: [1, 1, 2],
  tired: [2, 1, 0],
}

/** Made-up query for "it", and keys and values for every word. */
export const QUERY_IT = [1, 2, 0]
export const KEYS: Record<HandToken, number[]> = {
  animal: [2, 1, 1],
  street: [0, 1, 2],
  it: [1, 0, 1],
  tired: [1, 1, 0],
}
export const VALUES: Record<HandToken, number[]> = {
  animal: [1, 0, 2],
  street: [0, 1, 1],
  it: [1, 1, 0],
  tired: [0, 2, 1],
}
export const D_K = 3

export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp(x - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

/** Raw scores q_it · k_j: [4, 2, 1, 3]. */
export const RAW_SCORES = HAND_TOKENS.map((t) => dot(QUERY_IT, KEYS[t]))
/** Divided by √3: [2.31, 1.15, 0.58, 1.73]. */
export const SCALED_SCORES = RAW_SCORES.map((s) => s / Math.sqrt(D_K))
/** Softmax: [0.49, 0.15, 0.09, 0.27]. */
export const WEIGHTS = softmax(SCALED_SCORES)
/** Weighted sum of values: [0.57, 0.79, 1.40]. */
export const OUTPUT = [0, 1, 2].map((d) =>
  HAND_TOKENS.reduce((s, t, j) => s + WEIGHTS[j] * VALUES[t][d], 0),
)

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return s === '-0.00' ? '0.00' : s
}

// Seeded random numbers (the shuffle test, the scale slider) are shared by all posts.
export { rng, normals } from '@/components/story/seeded'

/** Sinusoidal position encoding, as in the paper: sin on even dims, cos on odd. */
export function positionEncoding(pos: number, d: number): number[] {
  const out: number[] = []
  for (let i = 0; i < d; i++) {
    const k = Math.floor(i / 2)
    const angle = pos / Math.pow(10000, (2 * k) / d)
    out.push(i % 2 === 0 ? Math.sin(angle) : Math.cos(angle))
  }
  return out
}

// Text colour for a number sitting on a weight cell. Picks whichever of the
// white or black reads better on the cell's actual fill, so no
// weight lands in the dead zone where neither is easy to read.
const lin = (c: number) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export function cellInk(w: number): string {
  const a = 0.06 + Math.max(0, Math.min(1, w)) * 0.86
  const bg = [10, 10, 11]
  const acc = [74, 222, 128]
  const [r, g, b] = acc.map((c, i) => c * a + bg[i] * (1 - a))
  const L = lum(r, g, b)
  const light = (lum(255, 255, 255) + 0.05) / (L + 0.05)
  const dark = (L + 0.05) / (lum(0, 0, 0) + 0.05)
  return light >= dark ? '#ffffff' : '#000000'
}
