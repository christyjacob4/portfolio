'use client'

// Act 5: the loop of the tiled kernel for one block of queries, line by line,
// with what is in near memory on each line. Driven by <Steps>.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'

const CODE = [
  'load Q_i',
  'm = -inf;  l = 0;  o = 0',
  'for j in blocks of K and V:',
  '    load K_j, V_j',
  '    s = Q_i @ K_j.T / sqrt(d)',
  '    m_new = max(m, s.max())',
  '    p = exp(s - m_new)',
  '    l = l * exp(m - m_new) + p.sum()',
  '    o = o * exp(m - m_new) + p @ V_j',
  '    m = m_new',
  'write o / l',
]

type Item = { id: string; label: string; role: 'q' | 'k' | 'v' | 'g' | 'm' | 'o' }

/** What each thing in near memory is, in a word. */
const WHAT: Record<string, string> = {
  'Q_i': 'queries',
  'K_j': 'keys',
  'V_j': 'values',
  s: 'scores',
  p: 'weights',
  m: 'max',
  l: 'sum',
  o: 'output',
  'o / l': 'final',
}
const Q: Item = { id: 'Q', label: 'Q_i', role: 'q' }
const K: Item = { id: 'K', label: 'K_j', role: 'k' }
const V: Item = { id: 'V', label: 'V_j', role: 'v' }
const STATS: Item[] = [
  { id: 'm', label: 'm', role: 'm' },
  { id: 'l', label: 'l', role: 'm' },
]
const O: Item = { id: 'o', label: 'o', role: 'o' }

type Stage = {
  lines: number[]
  title: string
  near: Item[]
  fresh: string[]
  reads: number
  kvReads: number
  writes: number
}

const STAGES: Stage[] = [
  { lines: [1], title: 'Load a block of queries', near: [Q], fresh: ['Q'], reads: 1, kvReads: 0, writes: 0 },
  {
    lines: [2],
    title: 'Start the running numbers',
    near: [Q, ...STATS, O],
    fresh: ['m', 'l', 'o'],
    reads: 1,
    kvReads: 0,
    writes: 0,
  },
  {
    lines: [3, 4],
    title: 'Load the first block of keys and values',
    near: [Q, K, V, ...STATS, O],
    fresh: ['K', 'V'],
    reads: 1,
    kvReads: 1,
    writes: 0,
  },
  {
    lines: [5],
    title: 'Score the tile',
    near: [Q, K, V, { id: 's', label: 's', role: 'g' }, ...STATS, O],
    fresh: ['s'],
    reads: 1,
    kvReads: 1,
    writes: 0,
  },
  {
    lines: [6, 7, 8],
    title: 'New maximum, exponentials, new sum',
    near: [Q, K, V, { id: 's', label: 'p', role: 'g' }, ...STATS, O],
    fresh: ['s', 'm', 'l'],
    reads: 1,
    kvReads: 1,
    writes: 0,
  },
  {
    lines: [9, 10],
    title: 'Fold the tile into the output',
    near: [Q, K, V, { id: 's', label: 'p', role: 'g' }, ...STATS, O],
    fresh: ['o', 'm'],
    reads: 1,
    kvReads: 1,
    writes: 0,
  },
  {
    lines: [3, 4],
    title: 'Next block: the old tile is overwritten',
    near: [Q, K, V, ...STATS, O],
    fresh: ['K', 'V'],
    reads: 1,
    kvReads: 2,
    writes: 0,
  },
  {
    lines: [11],
    title: 'Divide and write the output',
    near: [{ id: 'o', label: 'o / l', role: 'o' }],
    fresh: ['o'],
    reads: 1,
    kvReads: 2,
    writes: 1,
  },
]

/** The kernel's loop for one query block, with near memory beside it. Driven by <Steps>. */
export function KernelWalk() {
  const { step } = useStep(0)
  const i = Math.min(step, STAGES.length - 1)
  const s = STAGES[i]
  return (
    <div className="fa-kw" data-step={i}>
      <p className="fa-title">
        <span className="fa-title__n">{i + 1}</span> {s.title}
      </p>
      <pre className="fa-kw__code" aria-label="The loop, in pseudocode">
        {CODE.map((line, k) => (
          <span key={k} className={cx('fa-kw__line', s.lines.includes(k + 1) && 'is-on')} aria-current={s.lines.includes(k + 1) ? 'step' : undefined}>
            <b>{k + 1}</b>
            {line}
          </span>
        ))}
      </pre>
      <div className="fa-kw__near">
        <p className="fa-kw__label">
          In near memory now <span>(ringed: just arrived or changed)</span>
        </p>
        <div className="fa-chips fa-kw__chips">
          {s.near.map((c) => (
            <span key={c.id + c.label} className={cx('fa-chip', `is-${c.role}`, s.fresh.includes(c.id) && 'is-lit')}>
              {c.label}
              <small>{WHAT[c.label]}</small>
            </span>
          ))}
        </div>
      </div>
      <p className="fa-kw__ledger">
        Trips to far memory so far: Q block <strong>{s.reads}</strong>, K and V blocks <strong>{s.kvReads}</strong>,
        output <strong>{s.writes}</strong>. Score grid: <strong>0</strong>.
      </p>
    </div>
  )
}
