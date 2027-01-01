// Tests for the level model. Run: npm run test:story  (node --test, no dependencies)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyProgress,
  levels,
  outcome,
  parseProgress,
  placement,
  skillLevel,
  weakest,
} from './levels.ts'

const config = {
  slug: 't',
  skills: [
    { id: 'a', act: 'act-a', title: 'A', can: 'Do A' },
    { id: 'b', act: 'act-b', title: 'B', can: 'Do B' },
    { id: 'c', act: 'act-c', title: 'C', can: 'Do C' },
  ],
  allRight: { suggest: 'act-c' },
}
const [A, B] = config.skills

const rec = (role, skills, oks, extra = {}) => ({
  role,
  skills,
  attempts: oks.map((ok) => ({ ok })),
  hintAfter: null,
  revealAfter: null,
  t: 1,
  ...extra,
})
const withQ = (q, more = {}) => ({ ...emptyProgress(), q, ...more })

test('level 0 by default', () => {
  assert.equal(skillLevel(A, emptyProgress()), 0)
})

test('level 1: recognised in the diagnostic', () => {
  assert.equal(skillLevel(A, withQ({ d1: rec('diagnostic', ['a'], [true]) })), 1)
  assert.equal(skillLevel(A, withQ({ d1: rec('diagnostic', ['a'], [false]) })), 0)
})

test('level 2: read the act; reading alone never goes past 2', () => {
  const p = { ...emptyProgress(), read: { 'act-a': 1 } }
  assert.equal(skillLevel(A, p), 2)
  assert.equal(skillLevel(B, p), 0)
})

test('level 3: right after a narrower question', () => {
  const p = withQ({ q1: rec('act', ['a'], [false, true], { hintAfter: 1 }) })
  assert.equal(skillLevel(A, p), 3)
})

test('level 3: right first time but no callback yet', () => {
  assert.equal(skillLevel(A, withQ({ q1: rec('act', ['a'], [true]) })), 3)
})

test('level 3 not reached when the answer was revealed first', () => {
  const p = withQ({ q1: rec('act', ['a'], [true], { revealAfter: 0 }) })
  assert.equal(skillLevel(A, p), 0)
  const p2 = withQ({ q1: rec('act', ['a'], [false, false], { hintAfter: 1, revealAfter: 2 }) })
  assert.equal(skillLevel(A, p2), 0)
})

test('level 4: first time in its act and its callback right later', () => {
  const p = withQ({ q1: rec('act', ['a'], [true]), cb: rec('callback', ['a'], [true]) })
  assert.equal(skillLevel(A, p), 4)
})

test('a Check yourself question counts like a callback', () => {
  const p = withQ({ q1: rec('act', ['a'], [true]), f: rec('final', ['a'], [true]) })
  assert.equal(skillLevel(A, p), 4)
})

test('level 4 needs the own-act answer first time, not after help', () => {
  const p = withQ({
    q1: rec('act', ['a'], [false, true], { hintAfter: 1 }),
    cb: rec('callback', ['a'], [true]),
  })
  assert.equal(skillLevel(A, p), 3)
})

test('a hint shown before the first attempt means it was not independent', () => {
  const p = withQ({
    q1: rec('act', ['a'], [true], { hintAfter: 0 }),
    cb: rec('callback', ['a'], [true]),
  })
  assert.equal(skillLevel(A, p), 3)
})

test('a callback that needed a second go does not count for level 4', () => {
  const p = withQ({
    q1: rec('act', ['a'], [true]),
    cb: rec('callback', ['a'], [false, true], { hintAfter: 1 }),
  })
  // earned 3 (own act), minus one missed callback
  assert.equal(skillLevel(A, p), 2)
})

test('a missed callback drops the skill one level', () => {
  const base = { q1: rec('act', ['a'], [true]), cb: rec('callback', ['a'], [true]) }
  assert.equal(skillLevel(A, withQ(base)), 4)
  const p = withQ({ ...base, cb2: rec('final', ['a'], [false]) })
  assert.equal(skillLevel(A, p), 3)
})

test('a missed callback never goes below 0', () => {
  assert.equal(skillLevel(A, withQ({ cb: rec('callback', ['a'], [false]) })), 0)
})

test('level 5: level 4 plus the edge case and the explain-it question', () => {
  const four = {
    q1: rec('act', ['a'], [true]),
    cb: rec('callback', ['a'], [true]),
  }
  assert.equal(skillLevel(A, withQ({ ...four, e: rec('edge', ['a'], [true]) })), 4)
  assert.equal(
    skillLevel(
      A,
      withQ({ ...four, e: rec('edge', ['a'], [true]), x: rec('explain', ['a'], [false, true]) }),
    ),
    5,
  )
  // edge and explain without level 4 do nothing
  assert.equal(
    skillLevel(A, withQ({ e: rec('edge', ['a'], [true]), x: rec('explain', ['a'], [true]) })),
    0,
  )
})

test('practice questions count for nothing', () => {
  assert.equal(skillLevel(A, withQ({ p: rec('practice', ['a'], [true]) })), 0)
})

test('a question tagged with two skills counts for both', () => {
  const lv = levels(config, withQ({ d: rec('diagnostic', ['a', 'b'], [true]) }))
  assert.deepEqual(lv, { a: 1, b: 1, c: 0 })
})

test('outcome: resolved after a reveal, not correct', () => {
  const o = outcome(rec('act', ['a'], [], { revealAfter: 0 }))
  assert.equal(o.resolved, true)
  assert.equal(o.correct, false)
  assert.equal(o.answered, false)
})

test('placement: nothing suggested before the diagnostic is done', () => {
  assert.equal(placement(config, emptyProgress()).suggest, null)
})

test('placement: a right diagnostic answer folds its act and moves the suggestion on', () => {
  const p = withQ(
    {
      d1: rec('diagnostic', ['a'], [true], { folds: ['act-a'] }),
      d2: rec('diagnostic', ['b'], [false]),
    },
    { diagnostic: { done: true, total: 2 } },
  )
  const pl = placement(config, p)
  assert.deepEqual(pl.folded, ['act-a'])
  assert.equal(pl.suggest, 'act-b')
  assert.equal(pl.allRight, false)
})

test('placement: all right uses the configured suggestion', () => {
  const p = withQ(
    {
      d1: rec('diagnostic', ['a'], [true], { folds: ['act-a'] }),
      d2: rec('diagnostic', ['b'], [true]),
    },
    { diagnostic: { done: true, total: 2 } },
  )
  const pl = placement(config, p)
  assert.equal(pl.allRight, true)
  assert.equal(pl.suggest, 'act-c')
})

test('placement: all right needs every question answered', () => {
  const p = withQ(
    { d1: rec('diagnostic', ['a'], [true]) },
    { diagnostic: { done: true, total: 2 } },
  )
  assert.equal(placement(config, p).allRight, false)
})

test('placement: skipping folds nothing and starts at the first act', () => {
  const p = withQ(
    { d1: rec('diagnostic', ['a'], [true], { folds: ['act-a'] }) },
    { diagnostic: { done: true, skipped: true } },
  )
  const pl = placement(config, p)
  assert.deepEqual(pl.folded, [])
  assert.equal(pl.suggest, 'act-a')
})

test('weakest: below target, lowest first, ties in post order', () => {
  const p = withQ(
    { q1: rec('act', ['b'], [true]), cb: rec('callback', ['b'], [true]) },
    { read: { 'act-c': 1 } },
  )
  assert.deepEqual(
    weakest(config, p).map((s) => s.id),
    ['a', 'c'],
  )
})

test('parseProgress survives garbage and keeps valid records', () => {
  assert.deepEqual(parseProgress('not json'), emptyProgress())
  assert.deepEqual(parseProgress(null), emptyProgress())
  assert.deepEqual(parseProgress('{"v":2}'), emptyProgress())
  const p = parseProgress(
    JSON.stringify({
      v: 1,
      q: { ok: rec('act', ['a'], [true]), bad: { role: 'act' } },
      read: { 'act-a': 5, x: 'no' },
      diagnostic: { done: true },
      depth: 'show',
    }),
  )
  assert.deepEqual(Object.keys(p.q), ['ok'])
  assert.deepEqual(p.read, { 'act-a': 5 })
  assert.equal(p.diagnostic.done, true)
  assert.equal(p.depth, 'show')
})
