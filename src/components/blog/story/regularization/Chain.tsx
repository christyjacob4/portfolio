'use client'

// Two small figures driven by the scroll: a gradient multiplied by the same factor at
// every layer (Act 4), and one dropout step on eight made-up units (Act 3).

import React from 'react'
import { useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { sci } from './sim'

// ---------------------------------------------------------------------------
// A gradient going back through 20 layers
// ---------------------------------------------------------------------------

const LAYERS = 20
/** Which factor, and how many layers back the gradient has travelled, at each step. */
const CHAIN_STEPS = [
  { factor: 0.5, n: 0 },
  { factor: 0.5, n: 1 },
  { factor: 0.5, n: 5 },
  { factor: 0.5, n: 10 },
  { factor: 0.5, n: 20 },
  { factor: 1.5, n: 20 },
]
const LO = -7
const HI = 4

/** Bars for the size of the gradient after 0, 1, 2 ... 20 layers, drawn on a log scale so that each gridline is a factor of a thousand. */
export function FadeChain() {
  const { step } = useStep(0)
  const s = CHAIN_STEPS[Math.min(step, CHAIN_STEPS.length - 1)]
  const vals = Array.from({ length: LAYERS + 1 }, (_, i) => Math.pow(s.factor, i))
  const h = (v: number) => Math.max(0.02, Math.min(1, (Math.log10(v) - LO) / (HI - LO)))
  const now = vals[s.n]
  const bad = now < 0.01 || now > 100
  return (
    <div className="rg-chain">
      <p className="rg-chain__head">
        <span>Each layer multiplies the gradient by</span>
        <strong>{s.factor}</strong>
      </p>
      <div className="rg-chain__plot" role="img" aria-label={`The gradient after ${s.n} layers is ${sci(now)} times its size at the output, with a factor of ${s.factor} per layer.`}>
        {[0, -3, -6].map((e) => (
          <span key={e} className="rg-chain__grid" style={{ bottom: `${((e - LO) / (HI - LO)) * 100}%` }}>
            <em>{e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${['⁰', '¹', '²', '³', '⁴', '⁵', '⁶'][Math.abs(e)]}`}</em>
          </span>
        ))}
        <div className="rg-chain__bars">
          {vals.map((v, i) => {
            const reached = i <= s.n
            return (
              <span key={i} className={cx('rg-chain__col', i === s.n && 'is-now')}>
                <i
                  style={{
                    height: `${h(v) * 100}%`,
                    background: !reached ? 'transparent' : v < 0.01 || v > 100 ? palette.warn : palette.accent,
                    borderColor: reached ? 'transparent' : 'rgba(255,255,255,0.12)',
                  }}
                />
              </span>
            )
          })}
        </div>
      </div>
      <div className="rg-chain__axis">
        <span>the output</span>
        <span>layers back</span>
        <span>layer 1</span>
      </div>
      <p className="rg-chain__read" aria-live="polite">
        After <strong>{s.n}</strong> {s.n === 1 ? 'layer' : 'layers'} back, the gradient is{' '}
        <strong style={{ color: bad ? palette.warn : palette.accent }}>{sci(now)}</strong> of its size at the output.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One dropout step on eight units
// ---------------------------------------------------------------------------

const ACTS = [1.2, 0.4, 0.9, 0, 0.7, 1.5, 0.3, 1.0]
const OFF = [false, true, false, false, true, true, true, false]
const WEIGHTS = [1, 1, 1, 1, 1, 1, 1, 1]

/** Eight units feeding one output: all on, half off, the rest doubled, and test time. */
export function DropoutSteps() {
  const { step } = useStep(0)
  const total = (f: (i: number) => number) => ACTS.reduce((s, a, i) => s + a * WEIGHTS[i] * f(i), 0)
  const all = total(() => 1)
  const masked = total((i) => (OFF[i] ? 0 : 1))
  const scaled = total((i) => (OFF[i] ? 0 : 2))
  const view = Math.min(step, 3)
  const showMask = view === 1 || view === 2
  const doubled = view === 2
  const sum = view === 0 || view === 3 ? all : view === 1 ? masked : scaled
  const label = ['All 8 units on: the sum', 'Half switched off: the sum', 'Survivors doubled: the sum', 'Test time, all on, nothing doubled: the sum'][view]
  return (
    <div className="rg-ds">
      <p className="rg-ds__title">{['Training step 0: the layer’s outputs', 'Training step: a random half switched off', 'Training step: the survivors doubled', 'Test time: every unit on'][view]}</p>
      <div className="rg-ds__units">
        {ACTS.map((a, i) => {
          const off = showMask && OFF[i]
          const val = off ? 0 : doubled ? a * 2 : a
          return (
            <span key={i} className={cx('rg-ds__unit', off && 'is-off', doubled && !off && 'is-up')}>
              <i>unit {i + 1}</i>
              <b>{val.toFixed(1)}</b>
            </span>
          )
        })}
      </div>
      <div className="rg-ds__sum">
        <span>{label}</span>
        <strong style={{ color: view === 1 ? palette.warn : palette.accent }}>{sum.toFixed(1)}</strong>
      </div>
      <p className="rg-ds__note">
        {view === 0
          ? 'Each unit sends its output to the next layer, which adds them up (every weight here is 1, to keep the sum easy to check).'
          : view === 1
            ? `The next layer now gets ${Math.round((masked / all) * 100)}% of what it was built to receive.`
            : view === 2
              ? 'Back to about the full total. On another step a different half is off, so the total wobbles around 6.0.'
              : 'There is no mask to draw, so the sum is the full, steady 6.0.'}
      </p>
    </div>
  )
}
