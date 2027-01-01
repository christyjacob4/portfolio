'use client'

// Act 3: dropout. Switching units off at random and keeping the total the same,
// and what happens to a trained network when units are taken away by hand.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { rng } from '@/components/story/seeded'
import { Chart, Legend } from './Chart'
import { DATA, N_HIDDEN, NET7, softmax } from './example'

const COLS = 16
const ORDINARY = palette.text
const WITH_DROPOUT = palette.accent

/** One tile per hidden unit, shaded by how strongly the unit fires on the 7. Units that are off get a red cross. */
function Units({ acts, off, label }: { acts: readonly number[]; off: boolean[]; label: string }) {
  const max = Math.max(...acts, 1e-6)
  return (
    <div className="rg-units" role="img" aria-label={label} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
      {acts.map((a, i) => (
        <span key={i} className={cx('rg-unit', off[i] && 'is-off')} style={{ background: off[i] ? undefined : withAlpha(palette.accent, 0.08 + (a / max) * 0.82) }} />
      ))}
    </div>
  )
}

function mask(seed: number, p: number, n = N_HIDDEN): boolean[] {
  const r = rng(seed * 7919 + 13)
  return Array.from({ length: n }, () => r() < p)
}

/** The score the network gives the digit 7: the sum of (hidden unit x weight), over the units that are on, plus a bias. */
function score(net: 'none' | 'dropout', off: boolean[], scale: number) {
  const { acts, W2, b2 } = NET7[net]
  let s = b2[7]
  for (let j = 0; j < acts.length; j++) if (!off[j]) s += W2[7][j] * acts[j] * scale
  return s
}

// ---------------------------------------------------------------------------
// Switching units off, and scaling up the rest
// ---------------------------------------------------------------------------

/** Draw random masks over the 128 hidden units for the 7 and see what they do to one output score. */
export function DropoutLab() {
  const [draw, setDraw] = useState(1)
  const [p, setP] = useState(0.5)
  const net = 'dropout'
  const acts = NET7[net].acts
  const off = mask(draw, p)
  const nOff = off.filter(Boolean).length
  const scale = 1 / (1 - p)
  const all = score(net, off.map(() => false), 1)
  const plain = score(net, off, 1)
  const scaled = score(net, off, scale)
  // 300 other masks, to show the spread
  const sample = useMemo(() => {
    const a: number[] = []
    const b: number[] = []
    for (let d = 100; d < 400; d++) {
      const m = mask(d, p)
      a.push(score(net, m, 1))
      b.push(score(net, m, 1 / (1 - p)))
    }
    return { a, b }
  }, [p])
  const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length
  const lo = Math.min(all, ...sample.a, ...sample.b) - 1
  const hi = Math.max(all, ...sample.a, ...sample.b) + 1
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const rows = [
    { key: 'a', title: 'Units off, survivors as they are', vals: sample.a, now: plain, color: palette.warn },
    { key: 'b', title: `Units off, survivors × ${scale.toFixed(scale % 1 === 0 ? 0 : 2)}`, vals: sample.b, now: scaled, color: palette.accent },
  ]
  return (
    <div className="rg-lab">
      <p className="rg-rule">
        Each tile is one of the 128 hidden units, brighter when it fires more on this 7. Red crossed tiles are switched off:{' '}
        <strong>
          {nOff} of 128 this time
        </strong>
        .
      </p>
      <Units acts={acts} off={off} label={`The 128 hidden units for the 7. ${nOff} are switched off.`} />
      <div className="rg-lab__row">
        <button type="button" className="rg-btn" onClick={() => setDraw((d) => d + 1)}>
          Draw a new mask
        </button>
        <div className="rg-lab__grow">
          <Slider label="Chance a unit is switched off" value={p} min={0.1} max={0.9} step={0.1} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} />
        </div>
      </div>
      <p className="rg-rule">
        The network’s score for “7” is a sum over hidden units. With all 128 on it is <strong>{all.toFixed(1)}</strong>. With this mask:
      </p>
      <div className="rg-gap__cards two">
        <div className="rg-stat">
          <span>Survivors as they are</span>
          <strong style={{ color: palette.warn }}>{plain.toFixed(1)}</strong>
          <em>about {Math.round((1 - p) * 100)}% of the full score</em>
        </div>
        <div className="rg-stat">
          <span>Survivors × {scale.toFixed(scale % 1 === 0 ? 0 : 2)}</span>
          <strong style={{ color: palette.accent }}>{scaled.toFixed(1)}</strong>
          <em>back near the full score</em>
        </div>
      </div>
      <div className="rg-dots" role="img" aria-label={`The score for 7 over 300 random masks. Unscaled, the scores centre on ${mean(sample.a).toFixed(1)}. Scaled up, they centre on ${mean(sample.b).toFixed(1)}. With every unit on it is ${all.toFixed(1)}.`}>
        <div className="rg-dots__tracks">
          {rows.map((r) => (
            <div className="rg-dots__row" key={r.key}>
              <span className="rg-dots__title">{r.title}</span>
              <div className="rg-dots__track">
                {r.vals.map((v, i) => (
                  <i key={i} style={{ left: pos(v), background: withAlpha(r.color, 0.35) }} />
                ))}
                <b className="rg-dots__now" style={{ left: pos(r.now), background: r.color }} />
                <span className="rg-dots__mean" style={{ left: pos(mean(r.vals)) }} />
              </div>
            </div>
          ))}
          <span className="rg-dots__line" style={{ left: pos(all) }} aria-hidden="true" />
        </div>
        <div className="rg-dots__axis">
          <span className="rg-dots__all" style={{ left: pos(all) }}>
            all 128 units on: {all.toFixed(1)}
          </span>
        </div>
      </div>
      <p className="rg-rule rg-rule--small">
        Each faint dot is the score under one of 300 other random masks; the big dot is the mask above; the white tick is the average of
        the row.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Taking units away from a trained network
// ---------------------------------------------------------------------------

const order = (() => {
  const r = rng(424242)
  const idx = Array.from({ length: N_HIDDEN }, (_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
})()

/** Remove hidden units from two trained networks and watch the 7 and the accuracy on 10,000 digits. */
export function KnockOut() {
  const [k, setK] = useState(64)
  const off = Array.from({ length: N_HIDDEN }, () => false)
  for (let i = 0; i < k; i++) off[order[i]] = true
  const K = DATA.KNOCK
  const idx = K.ks.indexOf(k)
  const scale = N_HIDDEN / (N_HIDDEN - k)
  const nets = [
    { id: 'none' as const, title: 'Ordinary network', color: ORDINARY },
    { id: 'dropout' as const, title: 'Trained with dropout', color: WITH_DROPOUT },
  ]
  const prob7 = (net: 'none' | 'dropout') => {
    const { acts, W2, b2 } = NET7[net]
    const logits = b2.map((b, c) => b + acts.reduce((s, a, j) => s + (off[j] ? 0 : W2[c][j] * a * scale), 0))
    return softmax(logits)[7]
  }
  return (
    <div className="rg-lab">
      <Slider label="Units switched off, out of 128" value={k} min={0} max={112} step={8} onChange={setK} format={(v) => `${v} (${Math.round((v / 128) * 100)}%)`} />
      <div className="rg-ko__nets">
        {nets.map((n) => (
          <div className="rg-ko__net" key={n.id}>
            <p className="rg-ko__title" style={{ color: n.color }}>
              {n.title}
            </p>
            <Units acts={NET7[n.id].acts} off={off} label={`${n.title}: ${k} of 128 hidden units switched off`} />
            <div className="rg-ko__nums">
              <span>
                Its confidence in 7
                <strong style={{ color: n.color }}>{(prob7(n.id) * 100).toFixed(0)}%</strong>
              </span>
              <span>
                Right on 10,000 digits
                <strong style={{ color: n.color }}>{K.rescaled[n.id][idx].toFixed(1)}%</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
      <Legend items={nets.map((n) => ({ label: n.title, color: n.color }))} />
      <Chart
        series={nets.map((n) => ({
          id: n.id,
          label: '',
          color: n.color,
          points: K.ks.map((kk, i) => [kk, K.rescaled[n.id][i]] as [number, number]),
          dots: true,
        }))}
        xDomain={[0, 112]}
        yDomain={[40, 92]}
        xTicks={[0, 16, 32, 48, 64, 80, 96, 112].map((v) => ({ v }))}
        yTicks={[40, 50, 60, 70, 80, 90].map((v) => ({ v, label: `${v}%` }))}
        marks={[{ x: k, color: palette.ink, dashed: true }]}
        xLabel="Hidden units switched off (of 128)"
        yLabel="Accuracy on 10,000 digits"
        height={230}
        ariaLabel={`Accuracy as hidden units are removed. With 64 of 128 removed, the ordinary network scores ${K.rescaled.none[8].toFixed(1)} percent and the dropout network ${K.rescaled.dropout[8].toFixed(1)} percent.`}
      />
    </div>
  )
}
