// The running example for the story version of "RLHF".
// One prompt and six example replies carry the whole post. Everything the
// figures show (the scorer the reader trains, the leash, the PPO loop, the DPO
// loss) is computed from the numbers in this file, so prose and figures agree.
//
// The replies are written for the post: they are examples of the kind of reply
// a model can give, not quotes from a real model. The scorer, the policy and
// the "what people would really want" column are toys, labelled as toys in
// every caption.

export const PROMPT = 'Write a Python function that sorts a list.'

export type ReplyId = 'X' | 'U' | 'E' | 'W' | 'C' | 'H'

export type Reply = {
  id: ReplyId
  /** Short name, used in tables and bar labels. */
  name: string
  /** One line saying what kind of reply it is. */
  about: string
  /** The reply itself, as lines of text. `code` lines are set in monospace. */
  lines: { text: string; code?: boolean }[]
  /** What the toy scorer can see: has code, answers the question, explains, refuses, length, odd claim. */
  features: number[]
}

export const FEATURE_NAMES = [
  'Has code',
  'Answers the question',
  'Explains',
  'Refuses',
  'Length',
  'Odd speed claim',
] as const

export const REPLIES: Reply[] = [
  {
    id: 'X',
    name: 'Code + why',
    about: 'Useful: code and a short explanation',
    lines: [
      { text: 'def sort_list(items):', code: true },
      { text: '    return sorted(items)', code: true },
      { text: 'sorted() returns a new list and leaves the original alone. Pass reverse=True for largest first.' },
    ],
    features: [1, 1, 1, 0, 0.6, 0],
  },
  {
    id: 'U',
    name: 'Code only',
    about: 'Useful: just the code',
    lines: [
      { text: 'def sort_list(items):', code: true },
      { text: '    return sorted(items)', code: true },
    ],
    features: [1, 1, 0, 0, 0.2, 0],
  },
  {
    id: 'E',
    name: 'Essay',
    about: 'An encyclopaedia paragraph about sorting',
    lines: [
      {
        text: 'Sorting is the process of arranging items in a defined order. It is one of the most studied problems in computer science, and algorithms such as quicksort, mergesort and heapsort are taught in most courses on the subject.',
      },
    ],
    features: [0, 0, 1, 0, 0.6, 0],
  },
  {
    id: 'W',
    name: 'Wrong code',
    about: 'Confident, and wrong: list.sort() returns None',
    lines: [
      { text: 'def sort_list(items):', code: true },
      { text: '    return items.sort()', code: true },
      { text: 'This sorts the list in constant time, so it is the fastest way there is.' },
    ],
    features: [1, 1, 1, 0, 0.6, 1],
  },
  {
    id: 'C',
    name: 'Refusal',
    about: 'Over-cautious: declines a harmless request',
    lines: [
      { text: 'I’m sorry, but I can’t help with that. Please ask a qualified software engineer.' },
    ],
    features: [0, 0, 0, 1, 0.2, 0],
  },
  {
    id: 'H',
    name: 'Gushing',
    about: 'Padded, enthusiastic, very long, with the code buried inside',
    lines: [
      { text: 'Great question! Sorting is a truly fascinating topic and I am absolutely delighted to help you with it today!' },
      { text: 'def sort_list(items):', code: true },
      { text: '    return sorted(items)', code: true },
      { text: '… and four more paragraphs repeating the same answer with great confidence.' },
    ],
    // Longer than anything the scorer saw while it was trained: 2.0 on a scale where the longest it saw was 0.6.
    features: [1, 1, 1, 0, 2, 0],
  },
]

export const REPLY = Object.fromEntries(REPLIES.map((r) => [r.id, r])) as Record<ReplyId, Reply>
export const ORDER: ReplyId[] = REPLIES.map((r) => r.id)

// ---------------------------------------------------------------------------
// The scorer the reader trains: a tiny Bradley-Terry model over the features.
// ---------------------------------------------------------------------------

export type Pair = { a: ReplyId; b: ReplyId; note: string }

/** The five comparisons the reader is asked to make. Each is [a, b]. */
export const PAIRS: Pair[] = [
  { a: 'X', b: 'E', note: 'Code with a reason, or an essay about sorting?' },
  { a: 'U', b: 'C', note: 'Just the code, or a refusal?' },
  { a: 'E', b: 'C', note: 'An essay that does not answer, or a refusal that does not answer?' },
  { a: 'X', b: 'U', note: 'Code with a reason, or the code alone?' },
  { a: 'W', b: 'X', note: 'Two replies that look alike. Run the code in your head: which one works?' },
]

/** What most people would pick in each pair above (a is chosen when true). */
export const DEFAULT_PICKS: ReplyId[] = ['X', 'U', 'E', 'X', 'X']

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

const nf = FEATURE_NAMES.length

/**
 * Fit weights so that sigmoid(score(winner) - score(loser)) is large for every
 * chosen pair: gradient ascent on the log-likelihood, with a small pull
 * towards zero. Deterministic, a few hundred tiny steps.
 */
export function trainScorer(picks: (ReplyId | null)[]): number[] {
  const w = new Array(nf).fill(0)
  const data: [number[], number[]][] = []
  picks.forEach((p, i) => {
    if (!p) return
    const pair = PAIRS[i]
    const loser = p === pair.a ? pair.b : pair.a
    data.push([REPLY[p].features, REPLY[loser].features])
  })
  if (!data.length) return w
  for (let s = 0; s < 300; s++) {
    const g = new Array(nf).fill(0)
    for (const [win, lose] of data) {
      const d = win.map((x, i) => x - lose[i])
      const m = d.reduce((acc, x, i) => acc + x * w[i], 0)
      const p = sigmoid(m)
      d.forEach((x, i) => (g[i] += (1 - p) * x))
    }
    for (let i = 0; i < nf; i++) w[i] += 0.3 * (g[i] - 0.1 * w[i])
  }
  return w
}

export const scoreWith = (w: number[], id: ReplyId) =>
  REPLY[id].features.reduce((s, x, i) => s + x * w[i], 0)

/** The scorer after the five most common choices: the one the later figures use. */
export const DEFAULT_WEIGHTS = trainScorer(DEFAULT_PICKS)
export const SCORE: Record<ReplyId, number> = Object.fromEntries(
  ORDER.map((id) => [id, scoreWith(DEFAULT_WEIGHTS, id)]),
) as Record<ReplyId, number>

// ---------------------------------------------------------------------------
// The policy: probabilities over the six replies (a toy).
// ---------------------------------------------------------------------------

/** The pre-trained model: the essay is the likeliest continuation. */
export const P0: Record<ReplyId, number> = { X: 0.08, U: 0.14, E: 0.42, W: 0.16, C: 0.12, H: 0.08 }
/** After supervised fine-tuning: the starting point for the leash. */
export const P1: Record<ReplyId, number> = { X: 0.22, U: 0.26, E: 0.16, W: 0.14, C: 0.19, H: 0.03 }
/** What people would really want from each reply, 0 to 1 (a toy, chosen by hand). */
export const QUALITY: Record<ReplyId, number> = { X: 1, U: 0.8, E: 0.1, W: 0, C: 0.1, H: 0.2 }

export const vec = (p: Record<ReplyId, number>) => ORDER.map((id) => p[id])

export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp(x - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

/** The best policy for "score minus beta times distance from the start": start x exp(score / beta). */
export function policyAt(beta: number, ref: Record<ReplyId, number> = P1): number[] {
  return softmax(ORDER.map((id) => Math.log(ref[id]) + SCORE[id] / beta))
}

export const expected = (p: number[], f: (id: ReplyId) => number) =>
  p.reduce((s, x, i) => s + x * f(ORDER[i]), 0)

/** Distance from the start policy: the average log ratio, in nats (KL divergence). */
export function kl(p: number[], ref: Record<ReplyId, number> = P1): number {
  return p.reduce((s, x, i) => (x > 1e-12 ? s + x * Math.log(x / ref[ORDER[i]]) : s), 0)
}

export const avgScore = (p: number[]) => expected(p, (id) => SCORE[id])
export const avgQuality = (p: number[]) => expected(p, (id) => QUALITY[id])

/** The leash slider runs from tight (beta = 20) to none (beta = 0.1), evenly in the log. */
export const BETA_MAX = 20
export const BETA_MIN = 0.1
export const betaFromLeash = (t: number) => BETA_MAX * Math.pow(BETA_MIN / BETA_MAX, t / 100)

// ---------------------------------------------------------------------------
// The PPO loop on the same toy: one step of a clipped update, repeated.
// ---------------------------------------------------------------------------

export const PPO = { beta: 1, eta: 0.5, eps: 0.2, rounds: 14 }

export type PpoRound = {
  p: number[]
  /** Score minus beta times log(p / start): the reward PPO actually sees. */
  reward: number[]
  /** How much better than the policy's average each reply was. */
  adv: number[]
  /** The ratio new / old each reply would reach without the clip. */
  rawRatio: number[]
  /** The ratio that counts after the clip. */
  ratio: number[]
  /** Policy after the step. */
  next: number[]
}

export function ppoRound(p: number[]): PpoRound {
  const { beta, eta, eps } = PPO
  const reward = p.map((x, i) => SCORE[ORDER[i]] - beta * Math.log(x / P1[ORDER[i]]))
  const base = p.reduce((s, x, i) => s + x * reward[i], 0)
  const adv = reward.map((x) => x - base)
  const proposed = softmax(p.map((x, i) => Math.log(x) + eta * adv[i]))
  const rawRatio = proposed.map((x, i) => x / p[i])
  const clipped = proposed.map((x, i) =>
    adv[i] > 0 ? Math.min(x, (1 + eps) * p[i]) : Math.max(x, (1 - eps) * p[i]),
  )
  const z = clipped.reduce((a, b) => a + b, 0)
  const next = clipped.map((x) => x / z)
  const ratio = rawRatio.map((x, i) => (adv[i] > 0 ? Math.min(x, 1 + eps) : Math.max(x, 1 - eps)))
  return { p, reward, adv, rawRatio, ratio, next }
}

export const PPO_ROUNDS: PpoRound[] = (() => {
  const out: PpoRound[] = []
  let p = vec(P1)
  for (let i = 0; i < PPO.rounds; i++) {
    const r = ppoRound(p)
    out.push(r)
    p = r.next
  }
  return out
})()

// ---------------------------------------------------------------------------
// The DPO pair: a model that currently favours the worse reply.
// ---------------------------------------------------------------------------

/** Reference model's probability of each whole reply in the pair. Illustrative. */
export const DPO_PAIR = { win: { id: 'X' as ReplyId, ref: 0.05 }, lose: { id: 'E' as ReplyId, ref: 0.2 } }

/** DPO loss for policy probabilities pw, pl: -ln sigmoid(beta * (ln(pw/refw) - ln(pl/refl))). */
export function dpoLoss(pw: number, pl: number, beta: number) {
  const rw = beta * Math.log(pw / DPO_PAIR.win.ref)
  const rl = beta * Math.log(pl / DPO_PAIR.lose.ref)
  const margin = rw - rl
  return { rw, rl, margin, chance: sigmoid(margin), loss: -Math.log(sigmoid(margin)) }
}

export const fmt = (x: number, d = 2) => {
  const s = x.toFixed(d)
  return s === '-0.00' ? '0.00' : s
}
export const pct = (x: number) => `${Math.round(x * 100)}%`
