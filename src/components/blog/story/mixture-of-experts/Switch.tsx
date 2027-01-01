'use client'

// Act 5: the Switch layer (one expert per token), and the published results
// it is credited with (Fedus et al., 2021).

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { EXPERTS, TOKENS, X_INDEX, X_PROBS, X_TOP2 } from './example'

const E = (i: number) => `E${i + 1}`
const CHOSEN = X_TOP2[0] // the larger of x's two scores: E5

/** One transformer block: attention stays, the feed-forward part splits into experts behind a router. */
export function SwitchLayer() {
  const { step } = useStep(0)
  const s = Math.min(step, 3)
  const split = s >= 1
  const routed = s >= 2
  return (
    <div className="mo-sw" data-step={s}>
      <div className="mo-sw__io">token {TOKENS[X_INDEX]} comes in</div>
      <div className={cx('mo-sw__part mo-sw__part--attn', s === 1 && 'is-note')}>
        <strong>Attention</strong>
        <span>every token looks at every token: unchanged</span>
      </div>
      <div className="mo-sw__part mo-sw__part--norm">
        <strong>Add &amp; normalise</strong>
      </div>
      {!split ? (
        <div className="mo-sw__part mo-sw__part--ffn is-on">
          <strong>Feed-forward</strong>
          <span>one block, used by every token</span>
        </div>
      ) : (
        <div className="mo-sw__moe">
          <div className={cx('mo-sw__part mo-sw__router', routed && 'is-on')}>
            <strong>Router</strong>
            <span>{routed ? `picks ${E(CHOSEN)}: probability ${X_PROBS[CHOSEN].toFixed(2)}` : 'scores every expert'}</span>
          </div>
          <div className="mo-sw__experts" role="img" aria-label={routed ? `${E(CHOSEN)} runs; the other seven do not` : 'Eight experts'}>
            {Array.from({ length: EXPERTS }, (_, e) => (
              <span key={e} className={cx('mo-sw__ex', routed && e === CHOSEN && 'is-on', routed && e !== CHOSEN && 'is-off')}>
                {E(e)}
              </span>
            ))}
          </div>
          {routed ? (
            <p className="mo-sw__out">
              output = {X_PROBS[CHOSEN].toFixed(2)} × {E(CHOSEN)}(x)
            </p>
          ) : null}
        </div>
      )}
      <div className="mo-sw__part mo-sw__part--norm">
        <strong>Add &amp; normalise</strong>
      </div>
      <div className="mo-sw__io">token out</div>
      {s === 3 ? (
        <div className="mo-sw__cost">
          <div>
            <span>Arithmetic per token</span>
            <b>1 feed-forward block</b>
            <i>ordinary model: 1</i>
          </div>
          <div>
            <span>Feed-forward weights held</span>
            <b>8 blocks</b>
            <i>ordinary model: 1</i>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Results from the paper
// ---------------------------------------------------------------------------

// Fedus et al., 2021, Table 1: 128 experts, a Switch or MoE layer at every other
// feed-forward layer, 100,000 steps. Quality is negative log perplexity (higher
// is better). Speed is examples per second.
const TABLE1: Record<string, { moe: [number, number]; switch: [number, number] }> = {
  '2.0': { moe: [-1.547, 840], switch: [-1.554, 860] },
  '1.25': { moe: [-1.559, 790], switch: [-1.553, 910] },
  '1.0': { moe: [-1.572, 860], switch: [-1.561, 1000] },
}
const T5_BASE: [number, number] = [-1.731, 1600]

function Bar({ value, min, max, color, label }: { value: number; min: number; max: number; color: string; label: string }) {
  return (
    <span className="mo-res__track">
      <i style={{ width: `${Math.max(2, ((value - min) / (max - min)) * 100)}%`, background: color }} />
      <b>{label}</b>
    </span>
  )
}

/** Top-2 against top-1, at the same number of steps, for three capacity factors. */
export function SwitchVsTop2() {
  const [cap, setCap] = useState('1.0')
  const t = TABLE1[cap]
  const rows = [
    { name: 'Ordinary model (T5-Base)', q: T5_BASE[0], s: T5_BASE[1], color: palette.muted },
    { name: 'Two experts per token', q: t.moe[0], s: t.moe[1], color: palette.k },
    { name: 'One expert per token (Switch)', q: t.switch[0], s: t.switch[1], color: palette.accent },
  ]
  return (
    <div className="mo-res">
      <Segmented
        label="Capacity factor"
        value={cap}
        onChange={setCap}
        options={[
          { value: '1.0', label: 'Capacity 1.0' },
          { value: '1.25', label: 'Capacity 1.25' },
          { value: '2.0', label: 'Capacity 2.0' },
        ]}
      />
      <div className="mo-res__cols">
        <div>
          <p className="mo-res__h">Quality after 100,000 steps <span>higher is better; bars start at −1.80</span></p>
          {rows.map((r) => (
            <div className="mo-res__row" key={r.name}>
              <span className="mo-res__name">{r.name}</span>
              <Bar value={r.q} min={-1.8} max={-1.52} color={r.color} label={r.q.toFixed(3)} />
            </div>
          ))}
        </div>
        <div>
          <p className="mo-res__h">Speed <span>examples per second</span></p>
          {rows.map((r) => (
            <div className="mo-res__row" key={r.name}>
              <span className="mo-res__name">{r.name}</span>
              <Bar value={r.s} min={0} max={1700} color={r.color} label={String(r.s)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Same work per sequence, many more parameters (Table 9 of the paper). */
export function SameWork() {
  const rows = [
    { name: 'T5-Base', params: '0.2B', work: '124B', sparse: false },
    { name: 'Switch-Base', params: '7B', work: '124B', sparse: true },
    { name: 'T5-XXL', params: '11B', work: '6.3T', sparse: false },
    { name: 'Switch-XXL', params: '395B', work: '6.3T', sparse: true },
  ]
  return (
    <div className="mo-same" role="table" aria-label="Parameters and work per sequence for dense and Switch models">
      <div className="mo-same__row mo-same__row--head" role="row">
        <span role="columnheader">Model</span>
        <span role="columnheader">Parameters</span>
        <span role="columnheader">Work per sequence</span>
      </div>
      {rows.map((r) => (
        <div className={cx('mo-same__row', r.sparse && 'is-sparse')} role="row" key={r.name}>
          <span role="cell">{r.name}</span>
          <span role="cell">{r.params}</span>
          <span role="cell">{r.work} operations</span>
        </div>
      ))}
    </div>
  )
}

// Table 2 of the paper: the same 32-expert model trained three ways.
const PRECISION = [
  { name: 'float32 everywhere', quality: '−1.718', speed: '1,160', bad: false },
  { name: 'bfloat16 everywhere', quality: '−3.780', speed: '1,390', bad: true },
  { name: 'Selective: router in float32', quality: '−1.716', speed: '1,390', bad: false },
]

/** Quality and speed for three precision settings. bfloat16 everywhere diverged. */
export function PrecisionTable() {
  return (
    <div className="mo-prec" role="group" aria-label="Three precision settings, with quality and speed">
      {PRECISION.map((p, i) => (
        <div className={cx('mo-prec__card', p.bad && 'is-bad', i === 2 && 'is-best')} key={p.name}>
          <p className="mo-prec__name">{p.name}</p>
          <p className="mo-prec__stat">
            <span>Quality</span>
            <b>{p.quality}</b>
            {p.bad ? <em>diverged</em> : null}
          </p>
          <p className="mo-prec__stat">
            <span>Speed</span>
            <b>{p.speed}</b>
            <i>examples per second</i>
          </p>
        </div>
      ))}
    </div>
  )
}
