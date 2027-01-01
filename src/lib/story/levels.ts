// Pure model of a reader's progress through a story post.
//
// Everything that decides a skill's level, which acts fold after the
// diagnostic, and which acts are weakest lives here, with no React and no
// browser APIs, so it can be tested with `node --test` (see levels.test.mjs).
//
// The rules are METHOD.md's Levels table, exactly:
//   0  unaware               start, unless the diagnostic says otherwise
//   1  heard of it           diagnostic: recognised the idea
//   2  can follow along      read the act (scrolled through it)
//   3  can do with help      got the act's question right after a narrower question or a hint
//   4  can do independently  got a question on the skill right first time, and its callback right later
//   5  can teach it          level 4, plus the edge case and the explain-it question
//   A missed callback drops the skill one level. The default target is 4.

/** Where a question sits in the method. Decides what an answer counts towards. */
export type Role =
  | 'diagnostic' // "Where are you starting?"
  | 'act' // a question in the skill's own act
  | 'callback' // an unannounced question on an earlier skill, later in the post
  | 'final' // "Check yourself": counts like a callback
  | 'edge' // the edge case (level 5)
  | 'explain' // the explain-it-to-a-colleague question (level 5)
  | 'practice' // counts for nothing (exercises that cannot be failed)

export type Attempt = { ok: boolean; v?: unknown }

export type QuestionRecord = {
  role: Role
  skills: string[]
  attempts: Attempt[]
  /** Number of attempts made before the first hint or narrower question was shown; null if never. */
  hintAfter: number | null
  /** Number of attempts made before the reader asked to be told; null if never. */
  revealAfter: number | null
  /** Diagnostic only: acts that fold to a recap when this is answered right. */
  folds?: string[]
  /** Last change, ms since epoch. */
  t: number
}

export type Skill = {
  id: string
  /** The id of the act that teaches it (the Act component's id). */
  act: string
  /** Short act title, shown in the map and rail. */
  title: string
  /** What the reader can do, phrased as an ability ("Compute one token's attention by hand"). */
  can: string
}

export type StoryConfig = {
  slug: string
  skills: Skill[]
  /** Target level on every skill. Defaults to 4. */
  target?: number
  /** Where to send a reader who gets every diagnostic question right. */
  allRight?: { suggest: string; note?: string }
}

export type Progress = {
  v: 1
  q: Record<string, QuestionRecord>
  /** Acts the reader has scrolled through: act id -> ms since epoch. */
  read: Record<string, number>
  /** Set when the diagnostic has been finished (or skipped). */
  diagnostic: { done: boolean; skipped?: boolean; total?: number } | null
  /** Maths-and-code switch. null means "as the author set each block". */
  depth: 'show' | 'hide' | null
}

export const MAX_LEVEL = 5
export const DEFAULT_TARGET = 4

export const LEVEL_NAMES = [
  'New to you',
  'Heard of it',
  'Can follow it',
  'Can do it with help',
  'Can do it alone',
  'Can teach it',
] as const

export function emptyProgress(): Progress {
  return { v: 1, q: {}, read: {}, diagnostic: null, depth: null }
}

export type Outcome = {
  answered: boolean
  /** Got it right at some point before asking to be told. */
  correct: boolean
  /** Right on the first attempt, with no hint and no reveal before it. */
  firstTry: boolean
  /** The first attempt was wrong. */
  missed: boolean
  /** Settled: right, or shown the answer. */
  resolved: boolean
}

export function outcome(rec: QuestionRecord | undefined): Outcome {
  if (!rec) return { answered: false, correct: false, firstTry: false, missed: false, resolved: false }
  const before = rec.revealAfter ?? Infinity
  const counted = rec.attempts.slice(0, before)
  const correct = counted.some((a) => a.ok)
  const first = rec.attempts[0]
  const firstTry =
    !!first && first.ok && rec.revealAfter !== 0 && (rec.hintAfter === null || rec.hintAfter > 0)
  return {
    answered: rec.attempts.length > 0,
    correct,
    firstTry,
    missed: !!first && !first.ok,
    resolved: correct || rec.revealAfter !== null || rec.attempts.some((a) => a.ok),
  }
}

function recordsFor(progress: Progress, skill: string, roles: Role[]): QuestionRecord[] {
  return Object.values(progress.q).filter(
    (r) => roles.includes(r.role) && r.skills.includes(skill),
  )
}

/** Level of one skill, 0-5. */
export function skillLevel(skill: Skill, progress: Progress): number {
  const diag = recordsFor(progress, skill.id, ['diagnostic']).some((r) => outcome(r).firstTry)
  const read = !!progress.read[skill.act]
  const own = recordsFor(progress, skill.id, ['act']).map(outcome)
  const later = recordsFor(progress, skill.id, ['callback', 'final']).map(outcome)

  let earned = 0
  if (diag) earned = 1
  if (read) earned = 2
  if (own.some((o) => o.correct)) earned = 3
  if (own.some((o) => o.firstTry) && later.some((o) => o.firstTry)) earned = 4
  if (earned === 4) {
    const edge = recordsFor(progress, skill.id, ['edge']).some((r) => outcome(r).correct)
    const explain = recordsFor(progress, skill.id, ['explain']).some((r) => outcome(r).correct)
    if (edge && explain) earned = 5
  }
  const misses = later.filter((o) => o.missed).length
  return Math.max(0, earned - misses)
}

export function levels(config: StoryConfig, progress: Progress): Record<string, number> {
  const out: Record<string, number> = {}
  for (const s of config.skills) out[s.id] = skillLevel(s, progress)
  return out
}

export type Placement = {
  /** The diagnostic has been finished or skipped. */
  done: boolean
  skipped: boolean
  /** Acts folded to their recap because the diagnostic showed the reader holds them. */
  folded: string[]
  /** Every diagnostic question was answered right first time. */
  allRight: boolean
  /** The act to suggest starting from, or null before the diagnostic is done. */
  suggest: string | null
  note?: string
}

export function placement(config: StoryConfig, progress: Progress): Placement {
  const d = progress.diagnostic
  const done = !!d?.done
  const skipped = !!d?.skipped
  const diag = Object.values(progress.q).filter((r) => r.role === 'diagnostic')
  const folded = new Set<string>()
  if (!skipped) {
    for (const r of diag) if (outcome(r).firstTry) for (const a of r.folds ?? []) folded.add(a)
  }
  const total = d?.total ?? diag.length
  const allRight =
    done && !skipped && total > 0 && diag.length >= total && diag.every((r) => outcome(r).firstTry)

  const actOrder = config.skills.map((s) => s.act)
  let suggest: string | null = null
  let note: string | undefined
  if (done) {
    if (allRight && config.allRight) {
      suggest = config.allRight.suggest
      note = config.allRight.note
    } else {
      suggest = actOrder.find((a) => !folded.has(a)) ?? actOrder[0] ?? null
    }
  }
  return { done, skipped, folded: [...folded], allRight, suggest, note }
}

/** Skills below target, weakest first (ties keep post order). */
export function weakest(config: StoryConfig, progress: Progress, n = 3): Skill[] {
  const target = config.target ?? DEFAULT_TARGET
  const lv = levels(config, progress)
  return config.skills
    .map((s, i) => ({ s, i, l: lv[s.id] }))
    .filter((x) => x.l < target)
    .sort((a, b) => a.l - b.l || a.i - b.i)
    .slice(0, n)
    .map((x) => x.s)
}

/** Read stored JSON defensively. Anything malformed becomes an empty progress. */
export function parseProgress(raw: string | null | undefined): Progress {
  if (!raw) return emptyProgress()
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || data.v !== 1) return emptyProgress()
    const p = emptyProgress()
    if (data.q && typeof data.q === 'object') {
      for (const [id, r] of Object.entries<any>(data.q)) {
        if (!r || !Array.isArray(r.attempts) || !Array.isArray(r.skills)) continue
        p.q[id] = {
          role: r.role,
          skills: r.skills.filter((s: unknown) => typeof s === 'string'),
          attempts: r.attempts.map((a: any) => ({ ok: !!a?.ok, v: a?.v })),
          hintAfter: typeof r.hintAfter === 'number' ? r.hintAfter : null,
          revealAfter: typeof r.revealAfter === 'number' ? r.revealAfter : null,
          folds: Array.isArray(r.folds) ? r.folds : undefined,
          t: typeof r.t === 'number' ? r.t : 0,
        }
      }
    }
    if (data.read && typeof data.read === 'object') {
      for (const [k, v] of Object.entries(data.read)) if (typeof v === 'number') p.read[k] = v
    }
    if (data.diagnostic && typeof data.diagnostic === 'object') {
      p.diagnostic = {
        done: !!data.diagnostic.done,
        skipped: !!data.diagnostic.skipped,
        total: typeof data.diagnostic.total === 'number' ? data.diagnostic.total : undefined,
      }
    }
    if (data.depth === 'show' || data.depth === 'hide') p.depth = data.depth
    return p
  } catch {
    return emptyProgress()
  }
}
