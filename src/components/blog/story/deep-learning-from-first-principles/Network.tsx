'use client'

// Act 5: layers. Count the parameters, trace one forward pass through the tiny
// small network, then watch the real network read the real 7.

import React, { useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { usePoint } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { Pix } from './Pix'
import { DIGITS, fmt, N_IN, N_OUT, nice, relu, SEVEN, SEVEN_NET, TINY } from './example'

// ---------------------------------------------------------------------------
// Counting parameters
// ---------------------------------------------------------------------------

type Preset = 'digits' | 'small'

export function ParamCounter() {
  const [preset, setPreset] = useState<Preset>('digits')
  const [h, setH] = useState(128)
  const sizes = preset === 'digits' ? [N_IN, h, N_OUT] : [3, 5, 5, 2]
  const layers = sizes.slice(0, -1).map((n, i) => {
    const m = sizes[i + 1]
    return { from: n, to: m, weights: n * m, biases: m }
  })
  const total = layers.reduce((s, l) => s + l.weights + l.biases, 0)
  const maxTotal = preset === 'digits' ? N_IN * 512 + 512 + 512 * N_OUT + N_OUT : total
  return (
    <div className="dl-params">
      <div className="dl-params__ctl">
        <Segmented
          label="Network"
          value={preset}
          onChange={setPreset}
          options={[
            { value: 'digits', label: 'Our digit network' },
            { value: 'small', label: 'A small one: 3, 5, 5, 2' },
          ]}
        />
        {preset === 'digits' ? (
          <Slider label="Hidden units" value={h} min={1} max={512} step={1} onChange={setH} />
        ) : null}
      </div>
      <p className="dl-params__sizes" aria-label={`Layer sizes: ${sizes.join(', ')}`}>
        {sizes.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <span aria-hidden="true">→</span> : null}
            <b>{s}</b>
          </React.Fragment>
        ))}
      </p>
      <div className="dl-params__layers">
        {layers.map((l, i) => (
          <div key={i} className="dl-params__layer">
            <p className="dl-params__eq">
              <span className="dl-params__name">Layer {i + 1}</span>
              <span>
                {l.from} × {l.to} + {l.to} = <b>{nice(l.weights + l.biases)}</b>
              </span>
            </p>
            <div className="dl-params__bar" aria-hidden="true">
              <span style={{ width: `${(l.weights / maxTotal) * 100}%`, background: palette.q }} />
              <span style={{ width: `${(l.biases / maxTotal) * 100}%`, background: palette.accent }} />
            </div>
            <p className="dl-params__split">
              {nice(l.weights)} weights, {nice(l.biases)} biases
            </p>
          </div>
        ))}
      </div>
      <p className="dl-params__total">
        Total <b>{nice(total)}</b> numbers to learn
      </p>
      <p className="dl-legend">
        <span style={{ ['--c' as string]: palette.q }}>weights: one per connection</span>
        <span style={{ ['--c' as string]: palette.accent }}>biases: one per unit</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One forward pass through the tiny 2-3-2 network
// ---------------------------------------------------------------------------

const X_POS = [18, 52, 86]
const Y_IN = [34, 66]
const Y_HID = [20, 50, 80]
const Y_OUT = [34, 66]

function Node({ x, y, label, value, tone, lit, k }: { x: number; y: number; label: string; value: string; tone?: string; lit?: boolean; k?: string }) {
  const p = usePoint(k ?? '__none')
  return (
    <div
      className={cx('dl-node', (lit || (k && p.active)) && 'is-lit')}
      style={{ left: `${x}%`, top: `${y}%`, ['--c' as string]: tone ?? palette.text }}
      onMouseEnter={k ? p.on : undefined}
      onMouseLeave={k ? p.off : undefined}
    >
      <span className="dl-node__v">{value}</span>
      <span className="dl-node__l">{label}</span>
    </div>
  )
}

const STEP_TITLES = [
  'The input goes in',
  'Layer 1: multiply, add',
  'The bend: ReLU',
  'Layer 2: multiply, add',
]

export function ForwardPass() {
  const { step } = useStep(0)
  const [x1, setX1] = useState(TINY.x[0])
  const [x2, setX2] = useState(TINY.x[1])
  const [unit, setUnit] = useState(0)
  const x = [x1, x2]
  const z1 = TINY.w1.map((row, i) => row[0] * x[0] + row[1] * x[1] + TINY.b1[i])
  const h1 = z1.map(relu)
  const z2 = TINY.w2.map((row, i) => row.reduce((s, w, j) => s + w * h1[j], 0) + TINY.b2[i])
  const showH = step >= 1
  const hVals = step >= 2 ? h1 : z1
  const showOut = step >= 3
  const lines: { x1: number; y1: number; x2: number; y2: number; w: number; on: boolean }[] = []
  TINY.w1.forEach((row, i) =>
    row.forEach((w, j) => lines.push({ x1: X_POS[0], y1: Y_IN[j], x2: X_POS[1], y2: Y_HID[i], w, on: step >= 1 && (step > 1 || i === unit) })),
  )
  TINY.w2.forEach((row, i) =>
    row.forEach((w, j) => lines.push({ x1: X_POS[1], y1: Y_HID[j], x2: X_POS[2], y2: Y_OUT[i], w, on: step >= 3 })),
  )
  const eq = TINY.w1[unit]
  const sel = unit
  return (
    <div className="dl-fwd" data-step={step}>
      <p className="dl-hand__title">
        <span className="dl-hand__n">{step + 1}</span> {STEP_TITLES[step]}
      </p>
      <div className="dl-net" role="img" aria-label={`A network with 2 inputs, 3 hidden units and 2 outputs. Inputs ${fmt(x1, 1)} and ${fmt(x2, 1)}. ${showH ? `Hidden: ${hVals.map((v) => fmt(v)).join(', ')}.` : ''} ${showOut ? `Outputs: ${z2.map((v) => fmt(v, 3)).join(', ')}.` : ''}`}>
        <svg className="dl-net__lines" aria-hidden="true">
          {lines.map((l, i) => (
            <line
              key={i}
              x1={`${l.x1}%`}
              y1={`${l.y1}%`}
              x2={`${l.x2}%`}
              y2={`${l.y2}%`}
              stroke={l.w >= 0 ? palette.q : palette.k}
              strokeWidth={0.6 + Math.abs(l.w) * 3}
              strokeOpacity={l.on ? 0.75 : 0.14}
              style={{ transition: 'stroke-opacity 0.4s var(--sb-ease)' }}
            />
          ))}
        </svg>
        {x.map((v, j) => (
          <Node key={j} x={X_POS[0]} y={Y_IN[j]} label={`x${j + 1}`} value={fmt(v, 1)} tone={palette.ink} />
        ))}
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            className={cx('dl-node dl-node--btn', sel === i && step >= 1 && 'is-lit', !showH && 'is-off')}
            style={{ left: `${X_POS[1]}%`, top: `${Y_HID[i]}%`, ['--c' as string]: palette.text }}
            onClick={() => setUnit(i)}
            aria-label={`Hidden unit ${i + 1}${showH ? `: ${fmt(hVals[i])}` : ''}. Select to see its sum.`}
            aria-pressed={sel === i}
            disabled={step < 1}
          >
            <span className="dl-node__v">{showH ? fmt(hVals[i]) : ''}</span>
            <span className="dl-node__l">h{i + 1}</span>
          </button>
        ))}
        {z2.map((v, i) => (
          <Node key={i} x={X_POS[2]} y={Y_OUT[i]} label={`y${i + 1}`} value={showOut ? fmt(v, 3) : ''} tone={palette.accent} lit={showOut} />
        ))}
      </div>
      <div className="dl-fwd__calc" aria-live="polite">
        {step === 0 ? (
          <p>
            Two numbers in: x₁ = <b>{fmt(x1, 1)}</b>, x₂ = <b>{fmt(x2, 1)}</b>. Change them below.
            <span className="dl-fwd__sub">Next, each hidden unit adds them up, each times its own weight.</span>
          </p>
        ) : step === 1 ? (
          <p>
            h{sel + 1} = {fmt(eq[0], 1)} × {fmt(x1, 1)} {eq[1] < 0 ? '−' : '+'} {fmt(Math.abs(eq[1]), 1)} × {fmt(x2, 1)} {TINY.b1[sel] < 0 ? '−' : '+'} {fmt(Math.abs(TINY.b1[sel]), 1)} = <b>{fmt(z1[sel], 2)}</b>
            <span className="dl-fwd__sub">Select another unit to see its sum. All three: {z1.map((v) => fmt(v, 2)).join(', ')}.</span>
          </p>
        ) : step === 2 ? (
          <p>
            max(0, {z1.map((v) => fmt(v, 2)).join(' | ')}) = <b>{h1.map((v) => fmt(v, 2)).join(', ')}</b>
            <span className="dl-fwd__sub">{h1.every((v, i) => v === z1[i]) ? 'All three are positive, so the bend changes nothing here. Move x₂ down to −1.' : 'A negative sum becomes 0: that unit stays silent.'}</span>
          </p>
        ) : (
          <p>
            y₁ = 0.7 × {fmt(h1[0], 2)} − 0.2 × {fmt(h1[1], 2)} + 0.5 × {fmt(h1[2], 2)} + 0 = <b>{fmt(z2[0], 3)}</b>
            <span className="dl-fwd__sub">y₂ = <b>{fmt(z2[1], 3)}</b> the same way. Two numbers in, two numbers out.</span>
          </p>
        )}
      </div>
      <div className="dl-fwd__in">
        <Slider label="x₁" value={x1} min={-1} max={1} step={0.1} onChange={setX1} format={(v) => fmt(v, 1)} />
        <Slider label="x₂" value={x2} min={-1} max={1} step={0.1} onChange={setX2} format={(v) => fmt(v, 1)} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The real network reading the real 7
// ---------------------------------------------------------------------------

export function SevenThroughNet() {
  const [which, setWhich] = useState<'trained' | 'untrained'>('trained')
  const net = SEVEN_NET[which]
  const maxH = Math.max(...net.hidden)
  const active = net.hidden.filter((v) => v > 0).length
  const maxAbs = Math.max(...net.logits.map(Math.abs))
  const best = net.logits.indexOf(Math.max(...net.logits))
  return (
    <div className="dl-seven">
      <div className="dl-seven__ctl">
        <Segmented
          label="Which network"
          value={which}
          onChange={setWhich}
          options={[
            { value: 'trained', label: 'After training' },
            { value: 'untrained', label: 'Before training' },
          ]}
        />
      </div>
      <div className="dl-seven__flow">
        <div className="dl-seven__col dl-seven__col--in">
          <Pix values={SEVEN} label="The 7: 784 numbers" />
          <p>
            <b>784</b> pixels
          </p>
        </div>
        <span className="dl-seven__arrow" aria-hidden="true">
          →
        </span>
        <div className="dl-seven__col dl-seven__col--hid">
          <div
            className="dl-seven__cells"
            role="img"
            aria-label={`The 128 hidden units for this image. ${active} of them are above zero.`}
          >
            {net.hidden.map((v, i) => (
              <span key={i} style={{ background: v > 0 ? withAlpha(palette.ink, 0.12 + 0.88 * Math.min(1, v / maxH)) : 'rgba(255,255,255,0.05)' }} />
            ))}
          </div>
          <p>
            <b>128</b> hidden units, {active} active
          </p>
        </div>
        <span className="dl-seven__arrow" aria-hidden="true">
          →
        </span>
        <div className="dl-seven__col dl-seven__col--out">
          <ul className="dl-seven__out">
            {net.logits.map((v, i) => (
              <li key={i} className={cx(i === best && 'is-best')}>
                <span className="dl-seven__d">{DIGITS[i]}</span>
                <span className="dl-seven__track">
                  <span
                    style={{
                      width: `${(Math.abs(v) / maxAbs) * 50}%`,
                      [v >= 0 ? 'left' : 'right']: '50%',
                      background: v >= 0 ? (i === best ? palette.accent : palette.q) : palette.k,
                    }}
                  />
                </span>
                <span className="dl-seven__n">{v < 0 ? '−' + fmt(-v, 2) : fmt(v, 2)}</span>
              </li>
            ))}
          </ul>
          <p>
            <b>10</b> raw scores
          </p>
        </div>
      </div>
    </div>
  )
}
