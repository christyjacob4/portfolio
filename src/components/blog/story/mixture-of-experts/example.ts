// The running example for the story version of "Mixture of Experts".
// Every figure and every number in the prose comes from here, so they cannot
// disagree.
//
// Two examples carry the post:
//  1. A row of 8 experts and 8 tokens from one sentence that mixes prose,
//     code and a number: "Call f(x) to get 42". The router scores below are
//     made up (labelled illustrative wherever they appear), chosen so the
//     arithmetic for the token x can be checked by hand.
//  2. Mixtral 8x7B, with its published sizes (Jiang et al., 2024, Table 1),
//     whose parameter counts are computed here from those sizes.

// ---------------------------------------------------------------------------
// Tokens and router scores
// ---------------------------------------------------------------------------

export const EXPERTS = 8
export const TOKENS = ['Call', 'f', '(', 'x', ')', 'to', 'get', '42'] as const
export type Kind = 'prose' | 'code' | 'symbol' | 'number'
export const KIND_OF: Kind[] = ['prose', 'code', 'symbol', 'code', 'symbol', 'prose', 'prose', 'number']
export const X_INDEX = 3

/** Made-up router scores (logits): one row per token, one column per expert. */
export const LOGITS: number[][] = [
  [2.1, 0.3, -0.5, 1.6, 0.2, -1.0, 0.4, -0.3], // Call
  [0.1, -0.4, 1.0, -0.2, 2.2, 0.5, -0.8, 1.7], // f
  [-0.6, 2.3, 0.2, -1.1, 0.9, 1.8, -0.2, 0.0], // (
  [0.3, -0.2, 0.8, 0.1, 1.9, -0.6, 1.2, 1.5], //  x
  [-0.4, 2.0, -0.1, -0.9, 0.7, 2.2, 0.3, 0.1], // )
  [1.8, 0.2, -0.3, 2.0, -0.7, 0.4, 0.9, -0.5], // to
  [1.4, 0.6, 0.1, 1.2, 1.0, -0.4, -0.2, 1.3], //  get
  [-0.2, 0.5, 0.4, -0.5, 0.2, 0.3, 2.4, 1.1], //  42
]

export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp(x - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

/** Indices of the k largest values, best first. Ties go to the lower index. */
export function topK(xs: number[], k: number): number[] {
  return xs
    .map((x, i) => ({ x, i }))
    .sort((a, b) => b.x - a.x || a.i - b.i)
    .slice(0, k)
    .map((o) => o.i)
}

/** Router weights of one token: softmax over the kept scores only. */
export function routeWeights(logits: number[], k: number): { expert: number; weight: number }[] {
  const keep = topK(logits, k)
  const w = softmax(keep.map((i) => logits[i]))
  return keep.map((expert, j) => ({ expert, weight: w[j] }))
}

// --- The token x, by hand (Act 3) ------------------------------------------

export const X_LOGITS = LOGITS[X_INDEX]
/** Probabilities over all 8 experts: [0.07, 0.04, 0.11, 0.05, 0.33, 0.03, 0.16, 0.22]. */
export const X_PROBS = softmax(X_LOGITS)
export const X_TOP2 = topK(X_LOGITS, 2) // experts 5 and 8 (indices 4 and 7)
/** After keeping two and dividing by their sum: about 0.60 and 0.40. */
export const X_WEIGHTS = routeWeights(X_LOGITS, 2)
/** What the two chosen experts return for x (made up, 3 numbers each). */
export const X_OUTPUTS: Record<number, number[]> = {
  4: [5, 0, 10],
  7: [0, 5, 5],
}
/** 0.6 x [5, 0, 10] + 0.4 x [0, 5, 5] = [3, 2, 8] (with the rounded weights 0.6 and 0.4). */
export const X_MIXED = [0, 1, 2].map((d) => 0.6 * X_OUTPUTS[4][d] + 0.4 * X_OUTPUTS[7][d])

// ---------------------------------------------------------------------------
// Sizes: Mixtral 8x7B (Jiang et al., 2024, Table 1)
// ---------------------------------------------------------------------------

export const MIXTRAL = {
  dim: 4096,
  layers: 32,
  hidden: 14336,
  heads: 32,
  kvHeads: 8,
  headDim: 128,
  vocab: 32000,
  experts: 8,
  topK: 2,
}
/** A SwiGLU feed-forward block has three weight matrices. */
export const ffnParams = (dim: number, hidden: number) => 3 * dim * hidden
export const EXPERT_LAYER = ffnParams(MIXTRAL.dim, MIXTRAL.hidden) // 176,160,768
export const EXPERT_ALL_LAYERS = EXPERT_LAYER * MIXTRAL.layers // 5,637,144,576
const m = MIXTRAL
/** Attention in one layer: query and output are dim x dim; key and value are dim x (kv heads x head size). */
export const ATTN_LAYER = 2 * m.dim * m.dim + 2 * m.dim * m.kvHeads * m.headDim
/** Input and output embeddings (not shared with each other). */
export const EMBEDDINGS = 2 * m.vocab * m.dim
export const ROUTERS = m.layers * m.dim * m.experts
export const NORMS = (2 * m.layers + 1) * m.dim
export const ATTN_ALL = ATTN_LAYER * m.layers
/** Attention, embeddings and norms: the parts every token uses and that are stored once. About 1.61 billion. */
export const SHARED = ATTN_ALL + EMBEDDINGS + NORMS
/** A router in every layer: dim x (number of experts). Tiny, and only when there is more than one expert. */
export const routersFor = (experts: number) => (experts > 1 ? m.layers * m.dim * experts : 0)
export const mixtralTotal = (experts = m.experts) => SHARED + routersFor(experts) + experts * EXPERT_ALL_LAYERS
export const mixtralActive = (k = m.topK, experts = m.experts) => SHARED + routersFor(experts) + k * EXPERT_ALL_LAYERS
/** Mistral 7B: the same model with one feed-forward block per layer (no routers). About 7.24 billion. */
export const MISTRAL_7B = SHARED + EXPERT_ALL_LAYERS

export const B = (n: number, digits = 1) => `${(n / 1e9).toFixed(digits)}B`
export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

/**
 * Fill and text colour for a heat cell with strength w in [0, 1]. The fill skips
 * the middle greens, where neither light nor dark text reads well: weak cells
 * are dim green with light text, strong ones bright green with dark text.
 */
export function heatCell(w: number): { background: string; color: string } {
  const x = Math.max(0, Math.min(1, w))
  if (x < 0.5) return { background: `rgba(74, 222, 128, ${(0.1 + 0.3 * (x / 0.5)).toFixed(3)})`, color: '#ece8e1' }
  return { background: `rgba(74, 222, 128, ${(0.75 + 0.2 * ((x - 0.5) / 0.5)).toFixed(3)})`, color: '#06120a' }
}
