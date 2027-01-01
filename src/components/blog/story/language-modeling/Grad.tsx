'use client'

// Act 5 (and Act 6): what repeated multiplication does, and the learning
// signal flowing back through the running sentence.

import React, { useId, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { fmt, pct, SENTENCE, STEP_FACTOR, WERE_I } from './example'

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }

/** A number a reader can read: 13,781 or 0.0000266 or 7.9 × 10⁻³¹. */
export function plainNumber(v: number): string {
  if (v === 0) return '0'
  if (v >= 1000) return Math.round(v).toLocaleString('en-US')
  if (v >= 1) return v.toFixed(v >= 100 ? 0 : 2)
  if (v >= 0.0001) {
    const digits = Math.max(2, Math.ceil(-Math.log10(v)) + 1)
    return v.toFixed(digits)
  }
  if (v >= 1e-9) return v.toFixed(Math.ceil(-Math.log10(v)) + 1)
  const [m, e] = v.toExponential(1).split('e')
  return `${m} × 10${[...e].map((c) => SUP[c] ?? c).join('')}`
}

type Variant = 'factor' | 'gate'

const CONFIG = {
  factor: { min: 0.5, max: 1.5, step: 0.05, initial: 0.9, label: 'Factor at each step', maxSteps: 100, steps: 100, presets: [0.9, 1.0, 1.1] },
  gate: { min: 0.9, max: 1.0, step: 0.005, initial: 0.98, label: 'Forget gate at each step', maxSteps: 200, steps: 50, presets: [0.9, 0.98, 1.0] },
}

/**
 * Multiply 1 by the same number over and over, and watch where it goes.
 * "factor": a log chart, with the option of capping the size (gradient clipping).
 * "gate": the share left, on an ordinary scale, with the plain network for comparison.
 */
export function RepeatedMultiply({ variant = 'factor' }: { variant?: Variant }) {
  const c = CONFIG[variant]
  const [f, setF] = useState(c.initial)
  const [n, setN] = useState(c.steps)
  const [clip, setClip] = useState<'off' | 'on'>('off')
  const CAP = 10
  const raw = Math.pow(f, n)
  const value = variant === 'factor' && clip === 'on' ? Math.min(raw, CAP) : raw
  const capped = variant === 'factor' && clip === 'on' && raw > CAP
  const state = variant === 'factor' ? (f < 1 ? 'shrinks' : f > 1 ? 'grows' : 'stays') : ''

  return (
    <div className="lm-rep">
      <div className="lm-rep__controls">
        <Slider label={c.label} value={f} min={c.min} max={c.max} step={c.step} onChange={setF} format={(v) => v.toFixed(variant === 'gate' ? 3 : 2)} />
        <div className="lm-rep__presets" role="group" aria-label="Preset values">
          {c.presets.map((p) => (
            <button key={p} type="button" className={cx('lm-pill', Math.abs(p - f) < 1e-9 && 'is-on')} onClick={() => setF(p)}>
              {p === 1 ? '1.0' : String(p)}
            </button>
          ))}
        </div>
        <Slider label="Steps" value={n} min={1} max={c.maxSteps} onChange={setN} />
        {variant === 'factor' ? (
          <Segmented label="Clipping" value={clip} onChange={setClip} options={[{ value: 'off', label: 'No clipping' }, { value: 'on', label: `Clip at ${CAP}` }]} />
        ) : null}
      </div>
      <p className="lm-rep__sum" aria-live="polite">
        {variant === 'factor' ? (
          <>
            {fmt(f)} multiplied {n} times = <b className={cx(value < 1e-3 && 'is-low', value > 1e3 && 'is-high')}>{plainNumber(value)}</b>
            {capped ? <span className="lm-rep__clip"> (would be {plainNumber(raw)})</span> : null}
          </>
        ) : (
          <>
            After {n} {n === 1 ? 'step' : 'steps'} the cell keeps <b>{pct(raw)}</b> of what was written
          </>
        )}
      </p>
      {variant === 'factor' ? <LogChart f={f} n={n} clip={clip === 'on'} cap={CAP} /> : <ShareChart f={f} n={n} />}
      {variant === 'factor' ? (
        <p className="lm-note">
          The signal {state} with every step{capped ? ', and clipping holds it at the cap' : f < 1 && clip === 'on' ? '. Clipping does nothing here: there is nothing large to cap' : ''}.
        </p>
      ) : (
        <p className="lm-note">The dashed line is the plain network from Act 4, which keeps about {fmt(STEP_FACTOR)} per step.</p>
      )}
    </div>
  )
}

const TICK_LABEL: Record<number, string> = { '-5': '0.00001', '0': '1', '5': '100,000' }

const H = 230
const PAD = { l: 62, r: 14, t: 12, b: 30 }

function LogChart({ f, n, clip, cap }: { f: number; n: number; clip: boolean; cap: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const id = useId()
  const lo = -6
  const hi = 6
  const T = 100
  const x = (t: number) => PAD.l + (t / T) * (w - PAD.l - PAD.r)
  const y = (v: number) => {
    const L = Math.log10(Math.max(v, 1e-300))
    return PAD.t + ((hi - L) / (hi - lo)) * (H - PAD.t - PAD.b)
  }
  const pts = Array.from({ length: T + 1 }, (_, t) => {
    let v = Math.pow(f, t)
    if (clip) v = Math.min(v, cap)
    return `${t === 0 ? 'M' : 'L'} ${x(t).toFixed(1)} ${y(v).toFixed(1)}`
  }).join(' ')
  let vn = Math.pow(f, n)
  if (clip) vn = Math.min(vn, cap)
  const yn = y(vn)
  const off = yn < PAD.t || yn > H - PAD.b
  const ticks = [-5, 0, 5]
  const tone = f < 1 ? palette.warn : f > 1 ? palette.q : palette.accent
  return (
    <div ref={ref} className="lm-chart">
      <svg width={w} height={H} role="img" aria-label={`Chart on a log scale: ${fmt(f)} multiplied t times, for t up to 100. At ${n} steps the value is ${plainNumber(vn)}.`}>
        <defs>
          <clipPath id={id}>
            <rect x={PAD.l} y={PAD.t} width={w - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
          </clipPath>
        </defs>
        {ticks.map((e) => (
          <g key={e}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(10 ** e)} y2={y(10 ** e)} stroke={e === 0 ? palette.ruleStrong : palette.rule} />
            <text x={PAD.l - 8} y={y(10 ** e) + 4} textAnchor="end" className="lm-chart__tick">
              {TICK_LABEL[e]}
            </text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor={t === 0 ? 'start' : t === 100 ? 'end' : 'middle'} className="lm-chart__tick">
            {t}
          </text>
        ))}
        {clip ? (
          <g>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(cap)} y2={y(cap)} stroke={palette.q} strokeDasharray="4 4" />
            <text x={PAD.l + 6} y={y(cap) - 5} className="lm-chart__tick" fill={palette.q}>
              cap at {cap}
            </text>
          </g>
        ) : null}
        <g clipPath={`url(#${id})`}>
          <path d={pts} fill="none" stroke={tone} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
        {off ? (
          <text x={x(n)} y={yn < PAD.t ? PAD.t + 12 : H - PAD.b - 6} textAnchor={n > T * 0.7 ? 'end' : 'middle'} className="lm-chart__tick" fill={tone}>
            {yn < PAD.t ? 'off the top' : 'off the bottom'}
          </text>
        ) : (
          <circle cx={x(n)} cy={yn} r={5.5} fill={palette.ink} stroke="#09090b" strokeWidth={2} />
        )}
      </svg>
      <p className="lm-chart__axis">steps. Each grid line is 100,000 times the one below it.</p>
    </div>
  )
}

function ShareChart({ f, n }: { f: number; n: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const T = 200
  const x = (t: number) => PAD.l + (t / T) * (w - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v) * (H - PAD.t - PAD.b)
  const path = (k: number) => Array.from({ length: T + 1 }, (_, t) => `${t === 0 ? 'M' : 'L'} ${x(t).toFixed(1)} ${y(Math.pow(k, t)).toFixed(1)}`).join(' ')
  const vn = Math.pow(f, n)
  return (
    <div ref={ref} className="lm-chart">
      <svg width={w} height={H} role="img" aria-label={`Share of the memory left against steps. At ${n} steps a forget gate of ${fmt(f, 3)} keeps ${pct(vn)}.`}>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke={palette.rule} />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" className="lm-chart__tick">
              {Math.round(v * 100)}%
            </text>
          </g>
        ))}
        {[0, 50, 100, 150, 200].map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor={t === 0 ? 'start' : t === T ? 'end' : 'middle'} className="lm-chart__tick">
            {t}
          </text>
        ))}
        <path d={path(STEP_FACTOR)} fill="none" stroke={palette.muted} strokeWidth={2} strokeDasharray="5 5" />
        <path d={path(f)} fill="none" stroke={palette.accent} strokeWidth={2.6} strokeLinejoin="round" />
        <circle cx={x(n)} cy={y(vn)} r={5.5} fill={palette.ink} stroke="#09090b" strokeWidth={2} />
      </svg>
      <p className="lm-chart__axis">steps</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The learning signal from "were", flowing back through the sentence
// ---------------------------------------------------------------------------

/** The signal at "were" is 1. Each step back multiplies it by the factor. */
export function SignalBack() {
  const [f, setF] = useState(Number(STEP_FACTOR.toFixed(2)))
  const vals = SENTENCE.slice(0, WERE_I + 1).map((_, j) => Math.pow(f, WERE_I - j))
  const max = Math.max(1, ...vals)
  return (
    <div className="lm-back">
      <Slider label="Factor at each step back" value={f} min={0.3} max={1.5} step={0.01} onChange={setF} format={(v) => v.toFixed(2)} />
      <p className="lm-back__dir" aria-hidden="true">
        <span>the loss is measured here, at <b>were</b></span>
        <span>↓ the signal flows back, one step at a time</span>
      </p>
      <ol className="lm-back__rows">
        {vals
          .map((v, j) => ({ v, j }))
          .reverse()
          .map(({ v, j }) => (
            <li key={j} className={cx('lm-back__row', j === 1 && 'is-keys', j === WERE_I && 'is-now')}>
              <span className="lm-back__word">{SENTENCE[j]}</span>
              <span className="lm-back__bar">
                <span className={cx('lm-back__fill', v > 1 && 'is-big')} style={{ width: `${Math.max((v / max) * 100, 0.8)}%` }} />
              </span>
              <span className="lm-back__val">{plainNumber(v)}</span>
            </li>
          ))}
      </ol>
      <p className="lm-note">
        {f < 0.98
          ? `What reaches keys: ${plainNumber(Math.pow(f, WERE_I - 1))} of the signal. It has almost nothing to learn from.`
          : f > 1.02
            ? `What reaches keys: ${plainNumber(Math.pow(f, WERE_I - 1))} times the signal. Updates would be huge.`
            : 'A factor of exactly 1 passes the signal back unchanged.'}
      </p>
    </div>
  )
}
