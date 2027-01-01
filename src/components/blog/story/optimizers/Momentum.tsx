'use client'

// Act 2: momentum by hand. Gradients across the valley alternate +1, -1, +1; along it they
// are +0.1 every step. The velocity keeps a share (beta) of what it had, and adds the new gradient.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { velocities } from './example'

const across = (n: number) => Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 1 : -1))
const along = (n: number) => Array.from({ length: n }, () => 0.1)

function Strip({ title, note, grads, vels, show, scale }: { title: string; note: string; grads: number[]; vels: number[]; show: boolean; scale: number }) {
  const n = grads.length
  return (
    <div className="op-strip">
      <p className="op-strip__title">
        <b>{title}</b> {note}
      </p>
      <div className="op-strip__cols" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {grads.map((g, i) => (
          <div key={i} className="op-strip__col">
            <div className="op-strip__plot">
              <span className="op-strip__zero" />
              <span className="op-strip__g" style={{ height: `${(Math.abs(g) / scale) * 50}%`, [g >= 0 ? 'bottom' : 'top']: '50%' }} />
              <span className="op-strip__v" style={{ height: `${(Math.abs(vels[i]) / scale) * 50}%`, [vels[i] >= 0 ? 'bottom' : 'top']: '50%' }} />
            </div>
            {show ? (
              <span className="op-strip__num">
                <i>{(g > 0 ? '+' : '') + g}</i>
                <b>{(vels[i] > 0 ? '+' : '') + vels[i].toFixed(2)}</b>
              </span>
            ) : null}
            <span className="op-strip__step">{show || i % 2 === 0 || i === n - 1 ? i + 1 : ''}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function MomentumByHand() {
  const [beta, setBeta] = useState(0.9)
  const [n, setN] = useState<'3' | '12'>('3')
  const steps = Number(n)
  const ga = across(steps)
  const gb = along(steps)
  const va = velocities(ga, beta)
  const vb = velocities(gb, beta)
  const eta = 0.1
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
  const plainAlong = eta * sum(gb)
  const momAlong = eta * sum(vb)
  const lateAcross = Math.abs(va[va.length - 1])
  return (
    <div className="op-hand">
      <div className="op-controls op-controls--two">
        <Slider label="Momentum (beta)" value={beta} min={0} max={0.99} step={0.01} onChange={setBeta} format={(x) => x.toFixed(2)} />
        <Segmented label="Steps shown" value={n} onChange={setN} options={[{ value: '3', label: '3 steps' }, { value: '12', label: '12 steps' }]} />
      </div>
      <Strip title="Across the valley" note="the slope flips sign every step" grads={ga} vels={va} show={steps === 3} scale={2.2} />
      <Strip title="Along the valley" note="a gentle slope, always the same way" grads={gb} vels={vb} show={steps === 3} scale={2.2} />
      <ul className="op-legend">
        <li>
          <i className="op-key op-key--g" /> slope (the gradient)
        </li>
        <li>
          <i className="op-key op-key--v" /> velocity: {beta.toFixed(2)} of the last velocity, plus the new slope
        </li>
      </ul>
      <dl className="op-stats">
        <div>
          <dt>Across, the last velocity</dt>
          <dd className={cx(lateAcross < 0.9 && 'is-ok')}>{lateAcross.toFixed(2)} <small>(slope: 1.00)</small></dd>
        </div>
        <div>
          <dt>Along, distance covered</dt>
          <dd className="is-ok">{(momAlong / Math.max(plainAlong, 1e-9)).toFixed(1)}× <small>(plain {plainAlong.toFixed(2)}, momentum {momAlong.toFixed(2)})</small></dd>
        </div>
      </dl>
      <p className="op-note" style={{ color: palette.muted }}>Step size 0.1. Each column is one step.</p>
    </div>
  )
}
