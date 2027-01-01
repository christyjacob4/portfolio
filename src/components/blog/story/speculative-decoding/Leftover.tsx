'use client'

// Act 4: what is drawn after a rejection, why the pieces add up to the large
// model's probabilities, and a run that shows it.

import React, { useRef, useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import {
  DRAFTS,
  leftover,
  overlap,
  P3,
  P3_APPLY,
  pieces,
  piecesPlain,
  Q3,
  Q3_APPLY,
  rng,
  VOCAB,
} from './example'
import { Bar, Key } from './Parts'

const TITLES = [
  'Both models’ probabilities',
  'How much more did the large model want each token?',
  'Keep only the tokens it wanted more',
  'Rescale so the shares add to 1',
]
const MINUS = '−'
const signed = (x: number) => (Math.abs(x) < 1e-9 ? '0.00' : `${x > 0 ? '+' : MINUS}${Math.abs(x).toFixed(2)}`)

/**
 * The leftover distribution built in four stages. Under <Steps> it follows the
 * scroll. On its own (the reader's exercise) it shows the first three stages and
 * leaves the last blank until question `blankId` is settled.
 */
export function LeftoverBuilder({ set = 'example', blankId }: { set?: 'example' | 'apply'; blankId?: string }) {
  const { step, source } = useStep(0)
  const done = useResolved(blankId ?? '__none')
  const p = set === 'apply' ? P3_APPLY : P3
  const q = set === 'apply' ? Q3_APPLY : Q3
  const diff = p.map((x, i) => x - q[i])
  const kept = diff.map((d) => Math.max(0, d))
  const z = kept.reduce((a, b) => a + b, 0)
  const lo = leftover(p, q)
  const stage = source === 'none' ? 2 : Math.min(step, 3)
  const showLo = source === 'none' ? done : stage >= 3
  const words = set === 'apply' ? ['A', 'B', 'C'] : [...VOCAB]
  return (
    <div className="sd-left">
      {source !== 'none' ? (
        <p className="sd-left__title">
          <span className="sd-round__n">{stage + 1}</span> {TITLES[stage]}
        </p>
      ) : null}
      <div className="sd-left__table" role="table" aria-label="Building the leftover distribution">
        <div className="sd-left__row sd-left__row--head" role="row">
          <span role="columnheader">token</span>
          <span role="columnheader" className="is-target">large p</span>
          <span role="columnheader" className="is-draft">draft q</span>
          <span role="columnheader">{stage >= 1 ? `p ${MINUS} q` : ''}</span>
          <span role="columnheader">{stage >= 2 ? 'kept' : ''}</span>
          <span role="columnheader" className="is-out">{stage >= 2 ? 'leftover' : ''}</span>
        </div>
        {words.map((w, i) => (
          <div key={w} className="sd-left__row" role="row">
            <span role="rowheader" className="sd-left__tok">{w}</span>
            <span role="cell" className="is-target">{p[i].toFixed(2)}</span>
            <span role="cell" className="is-draft">{q[i].toFixed(2)}</span>
            <span role="cell" className={cx(diff[i] > 1e-9 ? 'is-up' : diff[i] < -1e-9 ? 'is-down' : 'is-flat')}>
              {stage >= 1 ? signed(diff[i]) : ''}
            </span>
            <span role="cell" className={cx(kept[i] === 0 && 'is-flat')}>{stage >= 2 ? kept[i].toFixed(2) : ''}</span>
            <span role="cell" className="is-out">
              {stage < 2 ? null : showLo ? (
                <Bar value={lo[i]} tone="out" text={lo[i].toFixed(2)} className="sd-bar--sm" />
              ) : (
                <b className="sd-left__q">?</b>
              )}
            </span>
          </div>
        ))}
        <div className="sd-left__row sd-left__row--sum" role="row">
          <span role="rowheader">total</span>
          <span role="cell">1.00</span>
          <span role="cell">1.00</span>
          <span role="cell">{stage >= 1 ? '0.00' : ''}</span>
          <span role="cell">{stage >= 2 ? z.toFixed(2) : ''}</span>
          <span role="cell" className="is-out">{stage < 2 ? '' : showLo ? '1.00' : '?'}</span>
        </div>
      </div>
      {source !== 'none' && stage >= 3 ? (
        <p className="sd-left__note">Divide each kept number by {z.toFixed(2)}.</p>
      ) : null}
    </div>
  )
}

/** The probability of each token, as the two pieces that make it up. */
export function Bookkeeping() {
  const [d, setD] = useState('example')
  const [fix, setFix] = useState<'leftover' | 'plain'>('leftover')
  const q = DRAFTS.find((x) => x.id === d)!.q
  const parts = (fix === 'leftover' ? pieces : piecesPlain)(P3, q)
  const scale = 0.7
  const w = (v: number) => `${(v / scale) * 100}%`
  return (
    <div className="sd-book">
      <Segmented label="Draft model" value={d} onChange={setD} options={DRAFTS.map((x) => ({ value: x.id, label: x.short }))} />
      <Segmented
        label="After a rejection, draw from"
        value={fix}
        onChange={setFix}
        options={[
          { value: 'leftover', label: 'The leftover' },
          { value: 'plain', label: 'Plain p' },
        ]}
      />
      <p className="sd-key">
        <span className="sd-key__item"><i className="sd-key__sw is-out" aria-hidden="true" />proposed and accepted</span>
        <span className="sd-key__item"><i className="sd-key__sw is-fix" aria-hidden="true" />rejected, then drawn</span>
        <span className="sd-key__item"><i className="sd-key__tick" aria-hidden="true" />large model p</span>
      </p>
      <div className="sd-book__rows" role="group" aria-label="Each token's probability as two pieces">
        {VOCAB.map((tok, i) => {
          const part = parts[i]
          const gap = part.total - P3[i]
          const ok = Math.abs(gap) < 1e-9
          return (
            <div key={tok} className="sd-book__row">
              <span className="sd-book__tok">{tok}</span>
              <span className="sd-book__bar">
                <span className="sd-book__seg is-out" style={{ width: w(part.accepted) }} />
                <span className="sd-book__seg is-fix" style={{ width: w(part.fixed) }} />
                <span className="sd-book__tick" style={{ left: w(P3[i]) }} />
              </span>
              <span className={cx('sd-book__eq', !ok && 'is-off')}>
                {part.accepted.toFixed(2)} + {part.fixed.toFixed(2)} = <strong>{part.total.toFixed(2)}</strong>
                <small>{ok ? `matches p = ${P3[i].toFixed(2)}` : `p is ${P3[i].toFixed(2)}: ${gap > 0 ? 'too high' : 'too low'}`}</small>
              </span>
            </div>
          )
        })}
      </div>
      <p className="sd-book__foot">
        A token is rejected {Math.round((1 - overlap(P3, q)) * 100)}% of the time, and that share is what the second piece is carved from.
      </p>
    </div>
  )
}

function pickFrom(dist: number[], r: () => number) {
  const u = r()
  let acc = 0
  for (let i = 0; i < dist.length; i++) {
    acc += dist[i]
    if (u < acc) return i
  }
  return dist.length - 1
}

/** Run the acceptance rule `m` times on the three-token position and count what is written. */
function simulate(q: number[], fix: 'leftover' | 'plain', m: number, r: () => number) {
  const lo = leftover(P3, q)
  const c = [0, 0, 0]
  for (let k = 0; k < m; k++) {
    const x = pickFrom(q, r)
    if (r() < Math.min(1, P3[x] / q[x])) c[x]++
    else c[pickFrom(fix === 'leftover' ? lo : P3, r)]++
  }
  return c
}

/** Draw many positions with the real rule and count what comes out. */
export function ExactnessLab() {
  const [d, setD] = useState('example')
  const [fix, setFix] = useState<'leftover' | 'plain'>('leftover')
  const [seed] = useState(() => {
    const r = rng(2024)
    return { r, c: simulate(Q3, 'leftover', 3000, r) }
  })
  const [counts, setCounts] = useState(seed.c)
  const gen = useRef(seed.r)
  const q = DRAFTS.find((x) => x.id === d)!.q
  const n = counts.reduce((a, b) => a + b, 0)

  const reset = () => {
    gen.current = rng(2024)
    setCounts([0, 0, 0])
  }
  const restart = (nd: string, nf: 'leftover' | 'plain') => {
    gen.current = rng(2024)
    setCounts(simulate(DRAFTS.find((x) => x.id === nd)!.q, nf, 3000, gen.current))
  }
  const draw = (m: number) => {
    const add = simulate(q, fix, m, gen.current)
    setCounts(counts.map((x, i) => x + add[i]))
  }
  const pctOf = (i: number) => (n ? counts[i] / n : 0)
  const gap = n ? Math.max(...VOCAB.map((_, i) => Math.abs(pctOf(i) - P3[i]))) : 0
  return (
    <div className="sd-lab">
      <Segmented label="Draft model" value={d} onChange={(v) => { setD(v); restart(v, fix) }} options={DRAFTS.map((x) => ({ value: x.id, label: x.short }))} />
      <Segmented
        label="After a rejection, draw from"
        value={fix}
        onChange={(v) => { setFix(v); restart(d, v) }}
        options={[
          { value: 'leftover', label: 'The leftover' },
          { value: 'plain', label: 'Plain p' },
        ]}
      />
      <Key items={[{ tone: 'target', label: 'large model p' }, { tone: 'draft', label: 'draft alone q' }, { tone: 'out', label: 'what the method wrote' }]} />
      <div className="sd-lab__rows" role="group" aria-label="Frequencies after the run">
        {VOCAB.map((tok, i) => (
          <div key={tok} className="sd-cmp__row">
            <span className="sd-cmp__tok">{tok}</span>
            <span className="sd-cmp__bars">
              <Bar value={P3[i]} tone="target" text={`${(P3[i] * 100).toFixed(1)}%`} />
              <Bar value={q[i]} tone="draft" text={`${(q[i] * 100).toFixed(1)}%`} />
              <Bar value={pctOf(i)} tone="out" text={n ? `${(pctOf(i) * 100).toFixed(1)}%` : '...'} />
            </span>
          </div>
        ))}
      </div>
      <div className="sd-lab__ctl">
        <button type="button" className="sb-btn" onClick={() => draw(1000)}>Draw 1,000</button>
        <button type="button" className="sb-btn" onClick={() => draw(10000)}>Draw 10,000</button>
        <button type="button" className="sb-btn sb-btn--quiet" onClick={reset} disabled={!n}>Reset</button>
        <span className="sd-lab__n" aria-live="polite">
          {n ? `${n.toLocaleString('en-US')} drawn, largest gap from p: ${(gap * 100).toFixed(1)} points` : 'Nothing drawn yet'}
        </span>
      </div>
    </div>
  )
}
