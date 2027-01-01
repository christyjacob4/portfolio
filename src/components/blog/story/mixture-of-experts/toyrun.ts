// A toy model of router training, for the collapse figure. It is not a
// trained network. It keeps only the feedback loop the post is about:
//
//  - Every token has a type (prose, code, symbol, number) and the router gives
//    each expert a score for it. The score is a bias shared by all tokens, plus
//    a small part that depends on the type, plus a random part that stands for
//    the differences between tokens.
//  - Each step, 64 tokens go to their top 2 experts. An expert that has seen
//    more tokens is better at its job (its skill grows with the number of
//    tokens it has processed), so the router is rewarded for choosing it and
//    raises its score. That is the rich-get-richer loop.
//  - The balancing term lowers the score of any expert that got more than its
//    fair share of the batch, in proportion to the excess.
//
// All numbers are made up; the shape of the result is what the figure shows.

export const N_EXPERTS = 8
export const N_KINDS = 4
export const KIND_NAMES = ['prose', 'code', 'symbol', 'number'] as const
export const BATCH = 64
export const STEPS = 1000
export const TOP_K = 2
export const BUCKET = 20 // steps per column of the timeline

export const LEVELS = [
  { label: 'Off', lambda: 0 },
  { label: 'Weak', lambda: 0.004 },
  { label: 'About right', lambda: 0.05 },
  { label: 'Far too strong', lambda: 30 },
] as const

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Run = {
  /** Fraction of the batch's expert slots each expert got, per step: [step][expert]. */
  share: number[][]
  /** The same, averaged over each BUCKET steps: [bucket][expert]. */
  timeline: number[][]
  /** Over the last 100 steps, where each token type went: [kind][expert], each row adds up to 1. */
  byKind: number[][]
  /** Share of the last 100 steps' slots taken by the two busiest experts. */
  topTwo: number
  /** The average share per expert over the last 50 steps. */
  final: number[]
}

const cache = new Map<number, Run>()

export function simulate(level: number): Run {
  const hit = cache.get(level)
  if (hit) return hit
  const lambda = LEVELS[level].lambda
  const r = rng(7)
  const gauss = () => {
    const u = Math.max(1e-9, r())
    const v = r()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  const N = N_EXPERTS
  const K = N_KINDS
  const G = Array.from({ length: N }, () => 0.08 * gauss()) // bias shared by every token
  const bal = new Array(N).fill(0) // what the balancing term has added
  const L = Array.from({ length: K }, () => Array.from({ length: N }, () => 0.05 * gauss()))
  const apt = Array.from({ length: K }, () => Array.from({ length: N }, () => 0.5 + 0.5 * r()))
  const seen = new Array(N).fill(0)
  const TAU = 1500
  const ETA = 0.02
  const JITTER = 1.0
  const CLIP = 1.3
  const share: number[][] = []
  const kindTotals = Array.from({ length: K }, () => new Array(N).fill(0))
  for (let t = 0; t < STEPS; t++) {
    const cnt = new Array(N).fill(0)
    const upd = Array.from({ length: K }, () => new Array(N).fill(0))
    const skill = seen.map((e) => 1 - Math.exp(-e / TAU))
    for (let b = 0; b < BATCH; b++) {
      const k = Math.floor(r() * K)
      const picked = L[k]
        .map((x, i) => ({ x: x + G[i] + bal[i] + JITTER * gauss(), i }))
        .sort((a, c) => c.x - a.x)
        .slice(0, TOP_K)
      for (const { i } of picked) {
        cnt[i]++
        upd[k][i] += 0.2 + skill[i] * apt[k][i]
        if (t >= STEPS - 100) kindTotals[k][i]++
      }
    }
    const f = cnt.map((c) => c / (BATCH * TOP_K))
    for (let i = 0; i < N; i++) seen[i] += cnt[i]
    for (let k = 0; k < K; k++)
      for (let i = 0; i < N; i++) L[k][i] += ((ETA * upd[k][i]) / BATCH) * K * 0.5
    for (let i = 0; i < N; i++) {
      let u = 0
      for (let k = 0; k < K; k++) u += upd[k][i]
      G[i] = Math.max(-CLIP, Math.min(CLIP, G[i] + (ETA * 1.2 * u) / BATCH))
      bal[i] -= lambda * (f[i] - 1 / N) * 3
    }
    share.push(f)
  }
  const timeline: number[][] = []
  for (let b = 0; b < STEPS / BUCKET; b++) {
    const rows = share.slice(b * BUCKET, (b + 1) * BUCKET)
    timeline.push(Array.from({ length: N }, (_, i) => rows.reduce((s, row) => s + row[i], 0) / rows.length))
  }
  const last = share.slice(-50)
  const final = Array.from({ length: N }, (_, i) => last.reduce((s, row) => s + row[i], 0) / last.length)
  const sorted = [...final].sort((a, b) => b - a)
  const byKind = kindTotals.map((row) => {
    const s = row.reduce((a, b) => a + b, 0) || 1
    return row.map((x) => x / s)
  })
  const run = { share, timeline, byKind, topTwo: sorted[0] + sorted[1], final }
  cache.set(level, run)
  return run
}
