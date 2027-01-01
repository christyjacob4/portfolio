'use client'

// Act 7: protect the weights that large inputs pass through, and the scoreboard.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Readout } from './Tracks'
import { AWQ_CHANNEL, AWQ_X, awqTry, f3, PPL, ROW, sgn } from './example'

const sg = (v: number, d = 3) => sgn((v >= 0 ? '+' : '') + v.toFixed(d))
const num = (v: number) => sgn(String(Number(v.toFixed(3))))
const LIMIT = Math.max(...ROW.map(Math.abs)) / Math.abs(ROW[AWQ_CHANNEL])

/** Scale the busy column up and its input down by the same factor: the product is unchanged, the miss is smaller. */
export function ProtectColumn() {
  const [f, setF] = useState(1)
  const r = awqTry(f)
  const base = awqTry(1)
  const past = f > LIMIT + 1e-9
  const scale = 1.8
  return (
    <div className="mq-fig">
      <Slider
        label="Scale the busy column up by"
        value={f}
        min={1}
        max={16}
        step={0.5}
        onChange={setF}
        format={(v) => `× ${v.toFixed(1)}`}
      />
      <div className="mq-prot" role="table" aria-label="Eight columns: weight, input, and the damage rounding does to the output">
        <div className="mq-prot__row mq-prot__row--head" role="row">
          <span role="columnheader">weight</span>
          <span role="columnheader">input</span>
          <span role="columnheader">damage to the output</span>
          <span role="columnheader" />
        </div>
        {r.scaled.map((w, i) => {
          const busy = i === AWQ_CHANNEL
          const d = r.contrib[i]
          return (
            <div key={i} className={cx('mq-prot__row', busy && 'is-busy')} role="row">
              <span role="cell">{num(w)}</span>
              <span role="cell">{num(r.xs[i])}</span>
              <span role="cell" className="mq-prot__bar">
                <i className="mq-add__axis" />
                <i
                  className={cx('mq-add__fill', d < 0 && 'is-neg')}
                  style={{ width: `${(Math.min(Math.abs(d), scale) / scale) * 50}%`, [d < 0 ? 'right' : 'left']: '50%' }}
                />
              </span>
              <span role="cell">{sg(d)}</span>
            </div>
          )
        })}
        <div className="mq-prot__row mq-prot__row--sum" role="row">
          <span role="cell" />
          <span role="cell" />
          <span role="cell" className="mq-add__total">Error in the output</span>
          <span role="cell">{sg(r.outErr)}</span>
        </div>
      </div>
      <p className="mq-key" aria-hidden="true">
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-q)' }} /> pushes the output up
        </span>
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-k)' }} /> pushes it down
        </span>
      </p>
      <Readout
        items={[
          { k: 'Busy column, weight × input', v: `${num(ROW[AWQ_CHANNEL])} × ${num(AWQ_X[AWQ_CHANNEL])} = ${(ROW[AWQ_CHANNEL] * AWQ_X[AWQ_CHANNEL]).toFixed(2)}` },
          { k: 'Its biggest possible miss', v: `${f3(r.bound)} (was ${f3(base.bound)})`, tone: 'accent' },
          { k: 'Step for the whole group', v: f3(r.s), tone: past ? 'warn' : undefined },
        ]}
      />
      {past ? (
        <p className="mq-note">
          The busy column is now the largest weight in the group, so the step grows for every weight.
        </p>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// The scoreboard
// ---------------------------------------------------------------------------

const METHODS = [
  { id: 'rtn', name: 'Rounding', color: palette.muted },
  { id: 'gptq', name: 'GPTQ', color: palette.k },
  { id: 'awq', name: 'AWQ', color: palette.v },
] as const

/** Perplexity of three 4-bit and 3-bit methods on WikiText-2: Table 4 of the AWQ paper. */
export function Scoreboard() {
  const [id, setId] = useState(PPL[0].id)
  const m = PPL.find((x) => x.id === id)!
  const max = 3.5
  return (
    <div className="mq-fig">
      <Segmented
        label="Model"
        value={id}
        onChange={setId}
        options={PPL.map((x) => ({ value: x.id, label: x.name }))}
      />
      <p className="mq-plain">
        Perplexity of the 16-bit model: <strong>{m.fp16.toFixed(2)}</strong>. Bars show how much <em>higher</em> each
        method’s perplexity is. Shorter is better.
      </p>
      {m.rows.map((row) => (
        <div key={row.bits} className="mq-score">
          <p className="mq-score__head">{row.bits}-bit weights, a scale for every 128</p>
          {METHODS.map((me) => {
            const v = row[me.id]
            const d = v - m.fp16
            return (
              <div key={me.id} className="mq-score__row">
                <span className="mq-score__name">{me.name}</span>
                <span
                  className="mq-score__bar"
                  role="img"
                  aria-label={`${me.name} at ${row.bits} bits: perplexity ${v.toFixed(2)}, ${d.toFixed(2)} higher than 16 bits`}
                >
                  <i style={{ width: `${Math.max(0.6, (d / max) * 100)}%`, background: me.color }} />
                </span>
                <span className="mq-score__val">
                  +{d.toFixed(2)} <em>{((d / m.fp16) * 100).toFixed(1)}%</em>
                </span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
