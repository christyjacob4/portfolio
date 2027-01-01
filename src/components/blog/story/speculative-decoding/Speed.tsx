'use client'

// Acts 5 and 6: how many tokens a round yields, and what that is worth.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { Chart } from './Chart'
import { Key } from './Parts'
import { bestK, CANDIDATES, expectedTokens, speedup, T_TARGET } from './example'

/** Each draft token survives only if every earlier one was accepted: alpha^i. */
export function SurvivalBars({ initialAlpha = 0.8, initialK = 5 }: { initialAlpha?: number; initialK?: number }) {
  const [alpha, setAlpha] = useState(initialAlpha)
  const [k, setK] = useState(initialK)
  const tot = expectedTokens(alpha, k)
  const cols = [{ label: 'large', v: 1 }, ...Array.from({ length: k }, (_, i) => ({ label: String(i + 1), v: Math.pow(alpha, i + 1) }))]
  return (
    <div className="sd-surv">
      <Slider label="Acceptance rate α" value={alpha} min={0.1} max={0.99} step={0.01} onChange={setAlpha} format={(v) => v.toFixed(2)} />
      <Slider label="Tokens drafted K" value={k} min={1} max={12} step={1} onChange={setK} />
      <div className="sd-surv__chart" role="img" aria-label={`Chance each token of the round arrives, with alpha ${alpha.toFixed(2)} and K ${k}: ${cols.map((c) => c.v.toFixed(2)).join(', ')}. They add up to ${tot.toFixed(2)} tokens per round.`}>
        {cols.map((c, i) => (
          <div key={i} className="sd-surv__col">
            <span className="sd-surv__v">{c.v >= 0.1 ? c.v.toFixed(2).replace(/^0/, '') : ''}</span>
            <span className="sd-surv__barbox">
              <span className={cx('sd-surv__bar', i === 0 && 'is-large')} style={{ height: `${c.v * 100}%` }} />
            </span>
            <span className="sd-surv__l">{c.label}</span>
          </div>
        ))}
      </div>
      <Key items={[{ tone: 'target', label: 'the large model’s own token' }, { tone: 'draft', label: 'a drafted token' }]} />
      <p className="sd-surv__sum">
        <span>
          Tokens in a round: all the bars added <strong>{tot.toFixed(2)}</strong>
        </span>
        <span className="sd-surv__ceil">Ceiling as K grows: {(1 / (1 - alpha)).toFixed(1)}</span>
      </p>
    </div>
  )
}

type Preset = 'own' | (typeof CANDIDATES)[number]['id']

/** The full speed-up calculation, with the speed-up for every K as a curve. */
export function SpeedupCalculator({
  initialAlpha = 0.8,
  initialK = 5,
  initialDraft = 4,
  candidates = false,
  revealId,
}: {
  initialAlpha?: number
  initialK?: number
  initialDraft?: number
  candidates?: boolean
  revealId?: string
}) {
  const [alpha, setAlpha] = useState(initialAlpha)
  const [k, setK] = useState(initialK)
  const [dms, setDms] = useState(initialDraft)
  const [preset, setPreset] = useState<Preset>(candidates ? 'tiny' : 'own')
  const revealed = useResolved(revealId ?? '__none')
  const target = T_TARGET
  const tokens = expectedTokens(alpha, k)
  const round = k * dms + target
  const s = speedup(alpha, k, dms, target)
  const best = bestK(alpha, dms, target)

  const choose = (p: Preset) => {
    setPreset(p)
    const c = CANDIDATES.find((x) => x.id === p)
    if (c) {
      setAlpha(c.alpha)
      setDms(c.ms)
    }
  }
  const maxK = 20
  const vals = Array.from({ length: maxK }, (_, i) => speedup(alpha, i + 1, dms, target))
  const lo = Math.min(1, ...vals)
  const hi = Math.max(1, ...vals)
  const span = Math.max(0.3, hi - lo)
  const ymin = lo - span * 0.12
  const ymax = hi + span * 0.12
  const bar = (v: number) => `${Math.min(100, (v / 160) * 100)}%`

  return (
    <div className="sd-calc">
      {candidates ? (
        <Segmented
          label="Draft model"
          value={preset}
          onChange={choose}
          options={[
            ...CANDIDATES.map((c) => ({ value: c.id as Preset, label: c.name })),
            { value: 'own' as Preset, label: 'Your own' },
          ]}
        />
      ) : null}
      <div className="sd-calc__sliders">
        <Slider label="Acceptance rate α" value={alpha} min={0.1} max={0.99} step={0.01} onChange={(v) => { setAlpha(v); setPreset('own') }} format={(v) => v.toFixed(2)} />
        <Slider label="Tokens drafted K" value={k} min={1} max={20} step={1} onChange={setK} />
        <Slider label="Draft step (ms)" value={dms} min={0.5} max={20} step={0.5} onChange={(v) => { setDms(v); setPreset('own') }} format={(v) => `${v} ms`} />
      </div>
      <div className="sd-calc__time" role="img" aria-label={`A round takes ${round} milliseconds: ${k} draft steps of ${dms} and one check of ${target}.`}>
        <span className="is-draft" style={{ width: bar(k * dms) }} />
        <span className="is-target" style={{ width: bar(target) }} />
        <em>{round} ms</em>
      </div>
      <dl className="sd-roof__out">
        <div>
          <dt>Tokens per round</dt>
          <dd>{tokens.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Round takes</dt>
          <dd>{round % 1 ? round.toFixed(1) : round} ms</dd>
        </div>
        <div>
          <dt>Speed-up</dt>
          <dd className="is-big">{s.toFixed(2)}×</dd>
        </div>
      </dl>
      <p className="sd-calc__eq">
        {tokens.toFixed(2)} × {target} ms ÷ ({k} × {dms} + {target}) ms = {s.toFixed(2)}
      </p>
      <Chart className="sd-calc__chart">
        {(W) => {
          const H = 210
          const pad = { l: 48, r: 14, t: 24, b: 50 }
          const xs = (kk: number) => pad.l + ((kk - 1) / (maxK - 1)) * (W - pad.l - pad.r)
          const ys = (v: number) => H - pad.b - ((v - ymin) / (ymax - ymin)) * (H - pad.t - pad.b)
          const pts = vals.map((v, i) => `${xs(i + 1).toFixed(1)},${ys(v).toFixed(1)}`).join(' ')
          const ticks = [2, 3, 4, 5, 6].filter((t) => t > ymin && t < ymax && Math.abs(ys(t) - ys(1)) > 16 && Math.abs(ys(t) - ys(best.s)) > 16)
          return (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Speed-up for each K from 1 to 20. It is highest at K ${best.k}, at ${best.s.toFixed(2)} times.`}>
              <text x={pad.l} y={12} fill="var(--sb-text)" fontSize="12">Speed-up over plain decoding</text>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={pad.l} x2={W - pad.r} y1={ys(t)} y2={ys(t)} stroke="var(--sb-rule)" />
                  <text x={pad.l - 8} y={ys(t) + 4} textAnchor="end" fill="var(--sb-muted)" fontSize="12">{t}×</text>
                </g>
              ))}
              <line x1={pad.l} x2={W - pad.r} y1={ys(1)} y2={ys(1)} stroke="var(--sb-rule-strong)" strokeDasharray="3 3" />
              <text x={pad.l - 8} y={ys(1) + 4} textAnchor="end" fill="var(--sb-muted)" fontSize="12">1×</text>
              <text x={pad.l - 8} y={ys(best.s) + 4} textAnchor="end" fill="var(--sb-q)" fontSize="12">{best.s.toFixed(1)}×</text>
              <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke="var(--sb-rule-strong)" />
              <polyline points={pts} fill="none" stroke="var(--sb-text)" strokeWidth="2" />
              <circle cx={xs(best.k)} cy={ys(best.s)} r="9" fill="none" stroke="var(--sb-q)" strokeWidth="2" />
              <circle cx={xs(k)} cy={ys(s)} r="5" fill="var(--sb-accent)" stroke="var(--sb-bg)" strokeWidth="1.5" />
              {[1, 5, 10, 15, 20].map((t) => (
                <text key={t} x={xs(t)} y={H - pad.b + 16} textAnchor="middle" fill="var(--sb-muted)" fontSize="12">{t}</text>
              ))}
              <text x={(pad.l + W - pad.r) / 2} y={H - 6} textAnchor="middle" fill="var(--sb-text)" fontSize="12">Tokens drafted per round, K</text>
            </svg>
          )
        }}
      </Chart>
      <p className="sd-calc__eq">
        Green dot: your K ({k}). Amber ring: the best K, {best.k}, at {best.s.toFixed(2)}×.
      </p>
      {candidates && revealed ? (
        <table className="sd-calc__table">
          <caption className="sb-visually-hidden">Best K and speed-up for each candidate</caption>
          <thead>
            <tr><th>Draft</th><th>α</th><th>Step</th><th>Best K</th><th>Speed-up</th></tr>
          </thead>
          <tbody>
            {CANDIDATES.map((c) => {
              const b = bestK(c.alpha, c.ms, target)
              return (
                <tr key={c.id}>
                  <td>{c.name}</td><td>{c.alpha}</td><td>{c.ms} ms</td><td>{b.k}</td><td>{b.s.toFixed(2)}×</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : null}
    </div>
  )
}
