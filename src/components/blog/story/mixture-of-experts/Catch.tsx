'use client'

// Act 8: what a sparse model costs (memory), and the training dashboard used
// in Check yourself.

import React from 'react'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { mixtralActive, mixtralTotal } from './example'

// Back-of-envelope: 2 bytes per parameter in 16-bit precision, 2 operations per
// active parameter per token. Llama 2 sizes are the models' published ones.
const MODELS = [
  { name: 'Llama 2 13B', held: 13e9, used: 13e9, tone: 'plain' },
  { name: 'Mixtral 8x7B', held: mixtralTotal(), used: mixtralActive(), tone: 'hero' },
  { name: 'Llama 2 70B', held: 70e9, used: 70e9, tone: 'plain' },
]

/** Memory to hold each model against the arithmetic for one token. */
export function TheCatch() {
  const mem = MODELS.map((m) => m.held * 2)
  const ops = MODELS.map((m) => m.used * 2)
  const memMax = Math.max(...mem)
  const opsMax = Math.max(...ops)
  const panel = (title: string, sub: string, vals: number[], max: number, color: string, unit: (v: number) => string) => (
    <div className="mo-catch__panel">
      <p className="mo-catch__h">
        {title} <span>{sub}</span>
      </p>
      {MODELS.map((m, i) => (
        <div className={cx('mo-catch__row', m.tone === 'hero' && 'is-hero')} key={m.name}>
          <span className="mo-catch__name">{m.name}</span>
          <span className="mo-catch__track">
            <i style={{ width: `${(vals[i] / max) * 100}%`, background: color }} />
            <b>{unit(vals[i])}</b>
          </span>
        </div>
      ))}
    </div>
  )
  return (
    <div className="mo-catch">
      {panel('Memory to hold the model', '16-bit numbers, 2 bytes each', mem, memMax, palette.k, (v) => `${(v / 1e9).toFixed(0)} GB`)}
      {panel('Arithmetic for one token', '2 operations per parameter used', ops, opsMax, palette.accent, (v) => `${(v / 1e9).toFixed(0)} billion`)}
    </div>
  )
}

// ---------------------------------------------------------------------------
// The training dashboard for the integrative question
// ---------------------------------------------------------------------------

const SHARES = [45, 45, 2, 2, 2, 2, 1, 1]

/** Eight experts, four devices, a flat loss. Made-up numbers for the question. */
export function Dashboard() {
  const devices = [0, 1, 2, 3].map((d) => SHARES[2 * d] + SHARES[2 * d + 1])
  return (
    <div className="mo-dash" role="img" aria-label={`Expert shares: ${SHARES.map((s, i) => `E${i + 1} ${s}%`).join(', ')}. Device loads: ${devices.map((s, i) => `D${i + 1} ${s}%`).join(', ')}. Loss flat.`}>
      <div className="mo-dash__block">
        <p className="mo-dash__h">Share of tokens per expert</p>
        {SHARES.map((s, i) => (
          <div className="mo-dash__row" key={i}>
            <span>E{i + 1}</span>
            <span className="mo-dash__track">
              <i style={{ width: `${s * 2}%`, background: s > 20 ? palette.warn : palette.accent }} />
            </span>
            <b>{s}%</b>
          </div>
        ))}
      </div>
      <div className="mo-dash__block">
        <p className="mo-dash__h">Load per device</p>
        {devices.map((s, i) => (
          <div className="mo-dash__row" key={i}>
            <span>D{i + 1}</span>
            <span className="mo-dash__track">
              <i style={{ width: `${s}%`, background: s > 50 ? palette.warn : palette.k }} />
            </span>
            <b>{s}%</b>
          </div>
        ))}
        <p className="mo-dash__loss">
          Loss: <strong>flat</strong> for the last 5,000 steps
        </p>
      </div>
    </div>
  )
}
