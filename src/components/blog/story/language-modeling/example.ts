// The running example for the story version of "Language Modeling & Recurrent
// Networks". Every figure and every number in the prose comes from here.
//
//   The keys that the man left on the table were missing
//
// The verb "were" has to agree with "keys", eight words earlier, with two
// singular nouns (man, table) standing in the way.

export const SENTENCE = 'The keys that the man left on the table were missing'.split(' ')
export const KEYS_I = 1
export const MAN_I = 4
export const TABLE_I = 8
export const WERE_I = 9

// ---------------------------------------------------------------------------
// Embeddings: words as points on a 2D map (Act 2). Illustrative positions.
// Both axes run from -1 to 1. Real embeddings have hundreds of numbers.
// ---------------------------------------------------------------------------

export type MapGroup = 'animals' | 'things' | 'people' | 'little words' | 'verbs'

export const MAP_WORDS: { w: string; x: number; y: number; g: MapGroup }[] = [
  { w: 'cat', x: -0.55, y: 0.82, g: 'animals' },
  { w: 'dog', x: -0.15, y: 0.8, g: 'animals' },
  { w: 'horse', x: -0.35, y: 0.5, g: 'animals' },
  { w: 'keys', x: 0.55, y: 0.42, g: 'things' },
  { w: 'table', x: 0.75, y: 0.05, g: 'things' },
  { w: 'chair', x: 0.38, y: 0.18, g: 'things' },
  { w: 'man', x: -0.75, y: -0.3, g: 'people' },
  { w: 'woman', x: -0.75, y: 0.1, g: 'people' },
  { w: 'king', x: -0.25, y: -0.3, g: 'people' },
  { w: 'queen', x: -0.25, y: 0.1, g: 'people' },
  { w: 'the', x: 0.1, y: -0.85, g: 'little words' },
  { w: 'that', x: 0.45, y: -0.7, g: 'little words' },
  { w: 'on', x: 0.2, y: -0.5, g: 'little words' },
  { w: 'left', x: -0.55, y: -0.9, g: 'verbs' },
  { w: 'were', x: -0.35, y: -0.65, g: 'verbs' },
  { w: 'missing', x: -0.85, y: -0.65, g: 'verbs' },
]

/** The word the reader places before the map shows where it really goes. */
export const PUPPY = { w: 'puppy', x: -0.32, y: 0.72 }

export const GROUP_OF_PUPPY: MapGroup = 'animals'

const POS: Record<string, [number, number]> = Object.fromEntries(
  MAP_WORDS.map((m) => [m.w, [m.x, m.y] as [number, number]]),
)

/** The two numbers the small network reads for each word of the sentence. */
export function embed(word: string): [number, number] {
  return POS[word.toLowerCase()]
}

export const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

// ---------------------------------------------------------------------------
// The small recurrent network (Acts 4 and 5).
// h_t = tanh(WH h_(t-1) + x_t), with x_t the word's two numbers. No bias.
// ---------------------------------------------------------------------------

export const WH = [
  [0.8, 0.2],
  [-0.2, 0.8],
]

export type V2 = [number, number]

/** One step: returns the numbers going into tanh, and the new box. */
export function rnnStep(h: V2, x: V2): { pre: V2; h: V2 } {
  const pre: V2 = [WH[0][0] * h[0] + WH[0][1] * h[1] + x[0], WH[1][0] * h[0] + WH[1][1] * h[1] + x[1]]
  return { pre, h: [Math.tanh(pre[0]), Math.tanh(pre[1])] }
}

/** The box after every word of the sentence, and the numbers going into tanh. */
export const RUN = (() => {
  const hs: V2[] = []
  const pres: V2[] = []
  let h: V2 = [0, 0]
  for (const w of SENTENCE) {
    const s = rnnStep(h, embed(w))
    h = s.h
    hs.push(s.h)
    pres.push(s.pre)
  }
  return { hs, pres }
})()

type M2 = [[number, number], [number, number]]
const mul = (A: M2, B: M2): M2 => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
]

/**
 * How far a small nudge to word j still moves the box after word t, compared
 * with the same nudge to word t itself. This is the derivative of the box
 * with respect to that word: a product of one factor per step in between
 * (each factor is the weights times the slope of tanh at that step).
 */
export function influence(t: number, j: number): number {
  if (j > t) return 0
  const slope = (k: number): M2 => [
    [1 - RUN.hs[k][0] ** 2, 0],
    [0, 1 - RUN.hs[k][1] ** 2],
  ]
  const size = (J: M2) => Math.sqrt(J.flat().reduce((s, v) => s + v * v, 0))
  let J: M2 = slope(j)
  const base = size(slope(t))
  for (let k = j + 1; k <= t; k++) J = mul(slope(k), mul(WH as M2, J))
  return size(J) / base
}

/** How much of "keys" still moves the box when the network reaches "were": under 1%. */
export const KEYS_AT_WERE = influence(WERE_I, KEYS_I)
/** The geometric mean of the eight factors between "keys" and "were". */
export const STEP_FACTOR = Math.pow(KEYS_AT_WERE, 1 / (WERE_I - KEYS_I))

// ---------------------------------------------------------------------------
// The gated memory (Act 6). Gate values are made up (illustrative), chosen to
// show what a trained cell could do. The cell arithmetic is computed live:
//   c_t = f * c_(t-1) + i * g      h_t = o * tanh(c_t)
// ---------------------------------------------------------------------------

export type Slot = { f: number; i: number; g: number; o: number }
export type GateRow = { word: string; A: Slot; B: Slot; note: string }

/** Slot A: is the subject plural? (+1 plural, -1 singular.) Slot B: inside a side clause? (1 yes, 0 no.) */
export const GATES: GateRow[] = [
  { word: 'The', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Nothing to store yet.' },
  { word: 'keys', A: { f: 0.98, i: 0.95, g: 1, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'A plural subject. Write it into slot A.' },
  { word: 'that', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.9, g: 1, o: 0.1 }, note: 'A side clause starts. Note it in slot B, leave A alone.' },
  { word: 'the', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Keep everything.' },
  { word: 'man', A: { f: 0.98, i: 0.05, g: -1, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'A singular noun, but it belongs to the side clause. Almost nothing is written to A.' },
  { word: 'left', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Keep everything.' },
  { word: 'on', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Keep everything.' },
  { word: 'the', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Keep everything.' },
  { word: 'table', A: { f: 0.98, i: 0.05, g: -1, o: 0.9 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Another singular noun, right before the verb. A verb comes next, so the output gate opens on slot A.' },
  { word: 'were', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.1, i: 0.0, g: 0, o: 0.1 }, note: 'The side clause is over. Forget slot B.' },
  { word: 'missing', A: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, B: { f: 0.98, i: 0.0, g: 0, o: 0.1 }, note: 'Keep everything.' },
]

export type CellState = { A: number; B: number; hA: number; hB: number }

/** The cell after each word, computed from the gate values above. */
export const CELL: CellState[] = (() => {
  const out: CellState[] = []
  let a = 0
  let b = 0
  for (const row of GATES) {
    a = row.A.f * a + row.A.i * row.A.g
    b = row.B.f * b + row.B.i * row.B.g
    out.push({ A: a, B: b, hA: row.A.o * Math.tanh(a), hB: row.B.o * Math.tanh(b) })
  }
  return out
})()

/** The product of the forget gates on slot A between "keys" and "were". */
export const KEEP_A = GATES.slice(KEYS_I + 1, WERE_I + 1).reduce((p, r) => p * r.A.f, 1)

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return s === '-0.00' ? '0.00' : s
}

/** Percent with sensible precision for tiny values: 0.6%, 12%, 100%. */
export function pct(x: number) {
  const p = x * 100
  if (p >= 9.5) return `${Math.round(p)}%`
  if (p >= 0.95) return `${p.toFixed(1)}%`
  if (p >= 0.095) return `${p.toFixed(1)}%`
  return p === 0 ? '0%' : '<0.1%'
}
