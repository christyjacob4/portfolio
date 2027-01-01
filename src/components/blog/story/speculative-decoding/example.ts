// The running example for the story version of "Speculative Decoding".
// Prose and figures read every number from here, so they cannot disagree.
//
// One sentence is generated, one round at a time: after "The quick brown fox"
// the draft model proposes five tokens. At the fourth position the vocabulary
// is shrunk to three tokens (lazy, sleepy, old) so the arithmetic can be done
// by hand. Those probabilities are a small worked example (A, B, C),
// given words. All probabilities are made up for illustration.

export const CONTEXT = ['The', 'quick', 'brown', 'fox']
export const SENTENCE_END = ['jumps', 'over', 'the', 'lazy', 'dog']

/** Assumed round timings for Llama 2 70B (target) and Llama 2 7B (draft). */
export const T_TARGET = 40
export const T_DRAFT = 4
export const K = 5

// ---------------------------------------------------------------------------
// The three-token position (A = 0.5/0.3, B = 0.3/0.5, C = 0.2/0.2)
// ---------------------------------------------------------------------------

export const VOCAB = ['lazy', 'sleepy', 'old'] as const
/** The large (target) model's probabilities. */
export const P3 = [0.5, 0.3, 0.2]
/** The draft model's probabilities. */
export const Q3 = [0.3, 0.5, 0.2]

/** A second set, for the reader's own exercise (leftover is not a single token). */
export const P3_APPLY = [0.5, 0.4, 0.1]
export const Q3_APPLY = [0.2, 0.3, 0.5]

/** Drafts the reader can try against the same large model. */
export const DRAFTS: { id: string; short: string; label: string; q: number[]; note: string }[] = [
  { id: 'example', short: 'Example', label: 'The example draft', q: Q3, note: 'likes sleepy too much' },
  { id: 'good', short: 'Better', label: 'A better draft', q: [0.45, 0.35, 0.2], note: 'close to the large model' },
  { id: 'bad', short: 'Poor', label: 'A poor draft', q: [0.1, 0.1, 0.8], note: 'mostly says old' },
  { id: 'same', short: 'Copy', label: 'A perfect copy', q: P3, note: 'the same as the large model' },
]

export const accept = (p: number, q: number) => (q <= 0 ? 1 : Math.min(1, p / q))
/** Chance that a token proposed by the draft is accepted, over all tokens. */
export const overlap = (p: number[], q: number[]) => p.reduce((s, pi, i) => s + Math.min(pi, q[i]), 0)
/** The distribution to sample from after a rejection: max(0, p - q), rescaled. */
export function leftover(p: number[], q: number[]): number[] {
  const r = p.map((pi, i) => Math.max(0, pi - q[i]))
  const z = r.reduce((a, b) => a + b, 0)
  return z > 0 ? r.map((x) => x / z) : p.slice()
}
/** Chance that some draft token is rejected. */
export const rejectChance = (p: number[], q: number[]) => 1 - overlap(p, q)

/** What the method outputs, token by token, split into its two pieces. */
export function pieces(p: number[], q: number[]) {
  const lo = leftover(p, q)
  const rej = rejectChance(p, q)
  return p.map((_, i) => {
    const accepted = Math.min(p[i], q[i]) // q * min(1, p/q)
    const fixed = rej * lo[i]
    return { accepted, fixed, total: accepted + fixed }
  })
}

/** The wrong fix-up: after a rejection, draw from plain p. */
export function piecesPlain(p: number[], q: number[]) {
  const rej = rejectChance(p, q)
  return p.map((_, i) => {
    const accepted = Math.min(p[i], q[i])
    const fixed = rej * p[i]
    return { accepted, fixed, total: accepted + fixed }
  })
}

/** The wrong rule of Act 3: keep the draft token only if it is the large model's top token, else write that top token. */
export const topOnly = (p: number[]) => p.map((x) => (x === Math.max(...p) ? 1 : 0))

// ---------------------------------------------------------------------------
// The round on screen (Act 2). q and p are for the drafted token only.
// u is the random number drawn for the check; accepted if u < p / q.
// ---------------------------------------------------------------------------

export type DraftToken = { tok: string; q: number; p: number; u: number }
export const ROUND: DraftToken[] = [
  { tok: 'jumps', q: 0.65, p: 0.8, u: 0.52 },
  { tok: 'over', q: 0.7, p: 0.6, u: 0.31 },
  { tok: 'the', q: 0.9, p: 0.9, u: 0.67 },
  { tok: 'sleepy', q: 0.5, p: 0.3, u: 0.74 },
  { tok: 'dog', q: 0.8, p: 0.85, u: 0.2 },
]
export const FIRST_REJECT = 3
export const CORRECTION = 'lazy'
export const ROUND_OUT = ['jumps', 'over', 'the', 'lazy']
export const PLAIN_MS = ROUND_OUT.length * T_TARGET
export const ROUND_MS = K * T_DRAFT + T_TARGET

// ---------------------------------------------------------------------------
// Speed-up arithmetic (Act 5 and 6)
// ---------------------------------------------------------------------------

/** Expected tokens per round: 1 + a + a^2 + ... + a^K. */
export function expectedTokens(alpha: number, k: number): number {
  if (alpha >= 1) return k + 1
  return (alpha * (1 - Math.pow(alpha, k))) / (1 - alpha) + 1
}
export function speedup(alpha: number, k: number, draftMs: number, targetMs: number): number {
  return (expectedTokens(alpha, k) * targetMs) / (k * draftMs + targetMs)
}
export function bestK(alpha: number, draftMs: number, targetMs: number, maxK = 20) {
  let best = { k: 1, s: 0 }
  for (let k = 1; k <= maxK; k++) {
    const s = speedup(alpha, k, draftMs, targetMs)
    if (s > best.s) best = { k, s }
  }
  return best
}

/** Candidate draft models for Act 6. Only the 7B row is a real pairing. */
export const CANDIDATES = [
  { id: 'tiny', name: 'Tiny model', alpha: 0.6, ms: 1.5 },
  { id: '7b', name: 'Llama 2 7B', alpha: 0.8, ms: 4 },
  { id: 'big', name: 'Large draft', alpha: 0.9, ms: 12 },
]

// ---------------------------------------------------------------------------
// Roofline numbers for one A100-80GB and a 70B model (a back-of-envelope estimate)
// ---------------------------------------------------------------------------

export const MODEL_BYTES = 70e9 * 2
export const HBM = 2e12
export const FLOPS = 312e12
/** Milliseconds to stream all the weights once. */
export const MEM_MS = (MODEL_BYTES / HBM) * 1000 // 70
/** Milliseconds of arithmetic for one token. */
export const TOK_MS = ((2 * 70e9) / FLOPS) * 1000 // 0.449
export const CROSSOVER = MEM_MS / TOK_MS // about 156 positions

export const passMs = (positions: number) => Math.max(MEM_MS, positions * TOK_MS)

/** Throughput model for Act 8 (alpha 0.8, K 5, draft a tenth of the target). */
export function batchModel(batch: number, alpha = 0.8, k = K) {
  const plain = (batch / passMs(batch)) * 1000
  const draftStep = Math.max(MEM_MS * 0.1, batch * TOK_MS * 0.1)
  const round = k * draftStep + passMs(batch * (k + 1))
  const spec = ((batch * expectedTokens(alpha, k)) / round) * 1000
  return { plain, spec, gain: spec / plain }
}

// ---------------------------------------------------------------------------
// Medusa tree (a made-up example): top-2 candidates for three positions
// ---------------------------------------------------------------------------

export const TREE_HEADS = [
  { who: 'the model’s own head', next: 'next token', cands: [['quick', 0.45], ['lazy', 0.3]] },
  { who: 'added head 1', next: 'the one after', cands: [['brown', 0.6], ['red', 0.25]] },
  { who: 'added head 2', next: 'and the one after that', cands: [['fox', 0.72], ['dog', 0.18]] },
] as const

export type TreeNode = { id: number; tok: string; depth: number; parent: number; leaf: number }
/** All nodes of the tree, depth-first. depth 1..3, 2 + 4 + 8 = 14 nodes. */
export const TREE: TreeNode[] = (() => {
  const out: TreeNode[] = []
  let leaf = 0
  const walk = (depth: number, parent: number) => {
    if (depth > 3) return
    for (const [tok] of TREE_HEADS[depth - 1].cands) {
      const id = out.length
      const node: TreeNode = { id, tok, depth, parent, leaf: -1 }
      out.push(node)
      if (depth === 3) node.leaf = leaf++
      walk(depth + 1, id)
    }
  }
  walk(1, -1)
  return out
})()
export const ancestors = (id: number): number[] => {
  const a: number[] = []
  for (let n = id; n >= 0; n = TREE[n].parent) a.push(n)
  return a
}

export const fmt = (x: number, d = 2) => x.toFixed(d)
export const pct = (x: number) => `${Math.round(x * 100)}%`
export { rng } from '@/components/story/seeded'
