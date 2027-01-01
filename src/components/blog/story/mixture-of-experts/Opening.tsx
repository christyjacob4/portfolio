'use client'

// The opening figure (what the name says, what the model holds, what a token
// uses) and Act 1 (a dense model: every token uses every parameter).

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { B, mixtralActive, mixtralTotal } from './example'

/** Three bars: what "8x7B" suggests, what Mixtral holds, what a token uses. */
export function NameVsNumbers() {
  const rows = [
    { label: 'What the name suggests', sub: '8 × 7B', value: 56e9, color: 'ghost', note: '56B' },
    { label: 'Held in memory', sub: 'every expert, every layer', value: mixtralTotal(), color: 'held', note: B(mixtralTotal()) },
    { label: 'Used for each token', sub: 'two experts of the eight', value: mixtralActive(), color: 'used', note: B(mixtralActive()) },
  ]
  return (
    <div
      className="mo-name"
      role="img"
      aria-label={`Mixtral 8x7B. The name suggests 56 billion parameters. It holds ${B(mixtralTotal())} and uses ${B(mixtralActive())} for each token.`}
    >
      {rows.map((r) => (
        <div className="mo-name__row" key={r.label}>
          <p className="mo-name__label">
            {r.label} <span>{r.sub}</span>
          </p>
          <div className="mo-name__track">
            <i className={cx('mo-name__bar', `is-${r.color}`)} style={{ width: `${(r.value / 56e9) * 100}%` }} />
            <b className="mo-name__num">{r.note}</b>
          </div>
        </div>
      ))}
      <p className="mo-name__scale">All three bars are drawn to the same scale. The dashed line marks 56B.</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: a dense model
// ---------------------------------------------------------------------------

const DENSE_TOKENS = [
  { text: 'to', kind: 'prose' },
  { text: 'x', kind: 'code' },
  { text: '42', kind: 'number' },
]
const CELLS = 24
const TRAIN_TOKENS = 300e9

export function fmtParams(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toPrecision(n >= 1e13 ? 3 : 2).replace(/\.0+$/, '')} trillion`
  if (n >= 1e9) return `${(n / 1e9).toPrecision(n >= 1e10 ? 3 : 2).replace(/\.0+$/, '')} billion`
  return `${Math.round(n / 1e6)} million`
}
function fmtOps(n: number): string {
  const three = (x: number) => String(Number(x.toPrecision(3)))
  if (n >= 1e12) return `${three(n / 1e12)} trillion`
  if (n >= 1e9) return `${three(n / 1e9)} billion`
  return `${Math.round(n / 1e6)} million`
}
function sci(n: number) {
  const e = Math.floor(Math.log10(n))
  return (
    <>
      {(n / 10 ** e).toFixed(1)} × 10<sup>{e}</sup>
    </>
  )
}

const PRESETS = [
  { value: '1.5e9', label: 'GPT-2 (1.5B)' },
  { value: '175e9', label: 'GPT-3 (175B)' },
  { value: '1e12', label: 'A dense 1T' },
]

/** A dense model: every token passes through every parameter. Size slider, per-token cost. */
export function DenseCost() {
  const [logN, setLogN] = useState(Math.log10(175e9))
  const n = 10 ** logN
  const presetValue = PRESETS.find((p) => Math.abs(Math.log10(Number(p.value)) - logN) < 0.005)?.value ?? 'custom'
  return (
    <div className="mo-dense">
      <Segmented
        label="Model size"
        value={presetValue}
        onChange={(v) => v !== 'custom' && setLogN(Math.log10(Number(v)))}
        options={[...PRESETS, ...(presetValue === 'custom' ? [{ value: 'custom', label: 'Your own' }] : [])]}
      />
      <Slider
        label="Parameters in the model"
        value={logN}
        min={8}
        max={12.3}
        step={0.01}
        onChange={setLogN}
        format={() => fmtParams(n)}
      />
      <div className="mo-dense__tokens">
        {DENSE_TOKENS.map((t) => (
          <div className="mo-dense__tok" key={t.text}>
            <span className="mo-dense__chip">
              <b>{t.text}</b>
              <i>{t.kind}</i>
            </span>
            <span className="mo-dense__strip" aria-hidden="true">
              {Array.from({ length: CELLS }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span className="mo-dense__all">all of it</span>
          </div>
        ))}
        <p className="mo-dense__legend">Each square is one 24th of the model. Lit means this token passes through it.</p>
      </div>
      <dl className="mo-dense__facts">
        <div>
          <dt>Parameters each token uses</dt>
          <dd>{fmtParams(n)}</dd>
          <dd className="mo-dense__sub">every one, for every token</dd>
        </div>
        <div>
          <dt>Work per token</dt>
          <dd>{fmtOps(2 * n)}</dd>
          <dd className="mo-dense__sub">operations: 2 × parameters</dd>
        </div>
        <div>
          <dt>Work to train</dt>
          <dd>{sci(6 * n * TRAIN_TOKENS)}</dd>
          <dd className="mo-dense__sub">if trained on 300B tokens: 6 × parameters × tokens</dd>
        </div>
      </dl>
    </div>
  )
}
