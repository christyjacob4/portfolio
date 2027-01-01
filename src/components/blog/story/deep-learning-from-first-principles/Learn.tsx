'use client'

// Act 7: being wrong, usefully. The loss curve, one weight walking downhill,
// backpropagation on a one-neuron chain, mini-batch noise, and the learning rate.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { BATCH_GRADS } from './data-core'
import { CHAIN, chain, fmt } from './example'

// ---------------------------------------------------------------------------
// -log(p)
// ---------------------------------------------------------------------------

const P_MIN = 0.01
const pOf = (v: number) => P_MIN * Math.pow(10, v / 50) // v in 0..100 gives 1% .. 100% (slider only: finer steps at small p)

export function LossCurve() {
  const [v, setV] = useState(50)
  const p = pOf(v)
  const loss = -Math.log(p)
  const W = 100
  const H = 58
  const X = (q: number) => 4 + q * (W - 8)
  const Y = (l: number) => H - 5 - (l / 4.7) * (H - 10)
  const pts: string[] = []
  for (let i = 0; i <= 120; i++) {
    const q = P_MIN + (i / 120) * (1 - P_MIN)
    pts.push(`${X(q).toFixed(2)},${Y(-Math.log(q)).toFixed(2)}`)
  }
  const marks = [
    { p: 0.9, name: '90%' },
    { p: 0.1, name: '10%' },
    { p: 0.01, name: '1%' },
  ]
  return (
    <div className="dl-loss">
      <svg className="dl-loss__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The loss, minus the natural log of the probability given to the true digit. At ${(p * 100).toFixed(1)} percent the loss is ${loss.toFixed(2)}.`}>
        <line x1="4" y1={H - 5} x2={W - 4} y2={H - 5} stroke={palette.ruleStrong} />
        <line x1="4" y1="3" x2="4" y2={H - 5} stroke={palette.ruleStrong} />
        <polyline points={pts.join(' ')} fill="none" stroke={palette.warn} strokeWidth="2.2" />
        {marks.map((m) => (
          <g key={m.name}>
            <line x1={X(m.p)} y1={Y(-Math.log(m.p))} x2={X(m.p)} y2={H - 5} stroke={palette.ruleStrong} strokeDasharray="2 3" />
            <circle cx={X(m.p)} cy={Y(-Math.log(m.p))} r="1.4" fill={palette.ink} />
          </g>
        ))}
        <line x1={X(p)} y1={Y(loss)} x2={X(p)} y2={H - 5} stroke={palette.accent} strokeWidth="1.4" />
        <line x1="4" y1={Y(loss)} x2={X(p)} y2={Y(loss)} stroke={palette.accent} strokeWidth="1.4" strokeDasharray="3 3" />
        <circle cx={X(p)} cy={Y(loss)} r="2.2" fill={palette.accent} stroke="#09090b" strokeWidth="1.5" />
      </svg>
      <div className="dl-loss__ticks" aria-hidden="true">
        {[0, 25, 50, 75, 100].map((t) => (
          <span key={t} style={{ left: `${4 + (t / 100) * 92}%` }}>
            {t}%
          </span>
        ))}
      </div>
      <p className="dl-loss__axes">
        <span>across: the probability the network gave the true digit</span>
        <span>up: the loss</span>
      </p>
      <Slider
        label="Probability for the true digit"
        value={v}
        min={0}
        max={100}
        step={1}
        onChange={setV}
        format={() => (p < 0.1 ? (p * 100).toFixed(1) : (p * 100).toFixed(0)) + '%'}
      />
      <dl className="dl-loss__read">
        <div>
          <dt>Loss</dt>
          <dd>
            −log({p.toFixed(2)}) = <b>{loss.toFixed(2)}</b>
          </dd>
        </div>
        {marks.map((m) => (
          <div key={m.name} className="dl-loss__mark">
            <dt>{m.name}</dt>
            <dd>{(-Math.log(m.p)).toFixed(2)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One weight, walking downhill
// ---------------------------------------------------------------------------

const slopeLoss = (w: number) => 0.25 * (w - 3) ** 2 + 0.4
const slopeOf = (w: number) => 0.5 * (w - 3)
const ETA1 = 0.8

export function SlopeWalk() {
  const [w, setW] = useState(6.5)
  const [steps, setSteps] = useState(0)
  const W = 100
  const H = 56
  const X = (x: number) => 4 + ((x + 0.5) / 7) * (W - 8)
  const Y = (l: number) => H - 5 - (l / 6.2) * (H - 10)
  const pts: string[] = []
  for (let i = 0; i <= 70; i++) {
    const x = -0.5 + i / 10
    pts.push(`${X(x).toFixed(2)},${Y(slopeLoss(x)).toFixed(2)}`)
  }
  const s = slopeOf(w)
  const next = w - ETA1 * s
  const L = slopeLoss(w)
  // tangent segment, 1.2 units each side
  const t0 = w - 1.2
  const t1 = w + 1.2
  const clipY = (y: number) => Math.max(1, Math.min(H - 4, y))
  const going = s > 0.02 ? 'left' : s < -0.02 ? 'right' : 'none'
  return (
    <div className="dl-walk">
      <svg className="dl-walk__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The loss as a function of one weight. The weight is ${w.toFixed(2)}, the slope is ${s.toFixed(2)}.`}>
        <line x1="4" y1={H - 5} x2={W - 4} y2={H - 5} stroke={palette.ruleStrong} />
        <polyline points={pts.join(' ')} fill="none" stroke={palette.warn} strokeWidth="2.2" />
        <line x1={X(t0)} y1={clipY(Y(L + s * (t0 - w)))} x2={X(t1)} y2={clipY(Y(L + s * (t1 - w)))} stroke={palette.v} strokeWidth="1.8" />
        {going !== 'none' ? (
          <path
            d={`M${X(w)} ${H - 3} L${X(next)} ${H - 3}`}
            stroke={palette.v}
            strokeWidth="2"
            markerEnd="url(#dl-arrow)"
          />
        ) : null}
        <defs>
          <marker id="dl-arrow" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto">
            <path d="M0 0L4 2L0 4Z" fill={palette.v} />
          </marker>
        </defs>
        <circle cx={X(w)} cy={Y(L)} r="2.2" fill={palette.ink} stroke="#09090b" strokeWidth="1.5" />
      </svg>
      <div className="dl-walk__read">
        <dl className="dl-read dl-read--tight">
          <div>
            <dt>Weight</dt>
            <dd>{fmt(w, 2)}</dd>
          </div>
          <div>
            <dt style={{ color: palette.v }}>Slope</dt>
            <dd>{fmt(s, 2)}</dd>
            <dd className="dl-read__what">
              {s > 0.02 ? 'positive: raising the weight raises the loss' : s < -0.02 ? 'negative: raising the weight lowers the loss' : 'flat: this is the bottom'}
            </dd>
          </div>
          <div>
            <dt>Step</dt>
            <dd className="dl-read__sum">
              new weight = {fmt(w, 2)} − {fmt(ETA1, 1)} × ({fmt(s, 2)}) = <b>{fmt(next, 2)}</b>
            </dd>
          </div>
        </dl>
        <Slider label="Weight" value={w} min={-0.4} max={6.4} step={0.05} onChange={(v) => { setW(v); setSteps(0) }} format={(v) => fmt(v, 2)} />
        <div className="dl-walk__btns">
          <button type="button" className="sb-btn" onClick={() => { setW(next); setSteps((n) => n + 1) }}>
            Take a step
          </button>
          <button type="button" className="sb-btn sb-btn--quiet" onClick={() => { setW(6.5); setSteps(0) }}>
            Start again
          </button>
          <span className="dl-walk__count">{steps} {steps === 1 ? 'step' : 'steps'} taken</span>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Backpropagation on a one-neuron chain
// ---------------------------------------------------------------------------

const NUDGE = 0.01

export function BackpropChain() {
  const { step } = useStep(0)
  const f = chain()
  const g = chain(CHAIN.w + NUDGE)
  const slopeW = f.dLdh * f.dhdz * f.dzdw
  const slopeB = f.dLdh * f.dhdz
  const numeric = (g.loss - f.loss) / NUDGE
  const nodes = [
    { id: 'x', name: 'x', val: String(CHAIN.x), grad: null as string | null, tone: palette.ink },
    { id: 'w', name: 'weight w', val: fmt(CHAIN.w, 1), grad: step >= 3 ? fmt(slopeW, 1) : null, tone: palette.q, param: true },
    { id: 'z', name: 'z', val: fmt(f.z, 1), grad: step >= 2 ? fmt(f.dLdh * f.dhdz, 1) : null, tone: palette.text },
    { id: 'h', name: 'h', val: fmt(f.h, 1), grad: step >= 1 ? fmt(f.dLdh, 1) : null, tone: palette.text },
    { id: 'L', name: 'loss', val: fmt(f.loss, 2), grad: step >= 1 ? '1' : null, tone: palette.warn },
  ]
  return (
    <div className="dl-chain" data-step={step}>
      <p className="dl-hand__title">
        <span className="dl-hand__n">{step + 1}</span>{' '}
        {['Run the numbers forward', 'Slope of the loss at its input', 'Pass it back through the bend', 'Pass it back to the weight', 'Check it by nudging the weight'][step]}
      </p>
      <p className="dl-chain__def">z = w × x + b    h = relu(z)    loss = (h − 2)²    with b = 0.1</p>
      <div className="dl-chain__row" role="img" aria-label={`A chain: x is ${CHAIN.x}, w is ${CHAIN.w}, z is ${fmt(f.z, 1)}, h is ${fmt(f.h, 1)}, loss is ${fmt(f.loss, 2)}.`}>
        {nodes.map((n, i) => (
          <React.Fragment key={n.id}>
            {i > 0 ? (
              <span className="dl-chain__arrow" aria-hidden="true">
                {i === 1 ? '×' : '→'}
              </span>
            ) : null}
            <div className={cx('dl-chain__node', n.param && 'is-param')} style={{ ['--c' as string]: n.tone }}>
              <span className="dl-chain__name">{n.name}</span>
              <span className="dl-chain__val">{n.val}</span>
              <span className={cx('dl-chain__grad', n.grad == null && 'is-off')} aria-hidden={n.grad == null}>
                {n.grad ?? '·'}
              </span>
            </div>
          </React.Fragment>
        ))}
      </div>
      <p className="dl-chain__key">
        <span style={{ ['--c' as string]: palette.ink }}>value going forward</span>
        <span style={{ ['--c' as string]: palette.v }}>slope of the loss going back</span>
      </p>
      <div className="dl-chain__calc" aria-live="polite">
        {step === 0 && (
          <p>
            z = 0.5 × 2 + 0.1 = {fmt(f.z, 1)}, h = relu({fmt(f.z, 1)}) = {fmt(f.h, 1)}, loss = ({fmt(f.h, 1)} − 2)² = <b>{fmt(f.loss, 2)}</b>
          </p>
        )}
        {step === 1 && (
          <p>
            loss = (h − 2)², so its slope with respect to h is 2 × (h − 2) = 2 × ({fmt(f.h, 1)} − 2) = <b>{fmt(f.dLdh, 1)}</b>
          </p>
        )}
        {step === 2 && (
          <p>
            z is positive, so ReLU has slope 1. The slope with respect to z is {fmt(f.dLdh, 1)} × 1 = <b>{fmt(f.dLdh * f.dhdz, 1)}</b>
          </p>
        )}
        {step === 3 && (
          <p>
            z = w × x + b, so z changes by x = {CHAIN.x} for each unit of w. The slope for w is {fmt(f.dLdh * f.dhdz, 1)} × {CHAIN.x} = <b>{fmt(slopeW, 1)}</b>. (For b it is {fmt(slopeB, 1)} × 1 = {fmt(slopeB, 1)}.)
          </p>
        )}
        {step === 4 && (
          <p>
            Raise w by {NUDGE}: loss goes from {fmt(f.loss, 4)} to {fmt(g.loss, 4)}, a change of {fmt(numeric, 2)} per unit of w. The slope said <b>{fmt(slopeW, 1)}</b>. Close, and exact as the nudge shrinks.
          </p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mini-batch noise
// ---------------------------------------------------------------------------

const SIZES = ['1', '8', '64', '512'] as const

export function BatchNoise() {
  const [zoom, setZoom] = useState<'wide' | 'zoom'>('wide')
  const range = zoom === 'wide' ? 0.25 : 0.02
  const W = 100
  const X = (g: number) => 50 + (g / range) * 46
  const rows = SIZES.map((k) => {
    const vals = BATCH_GRADS.batches[k as keyof typeof BATCH_GRADS.batches] as number[]
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length)
    return { k, vals, sd }
  })
  return (
    <div className="dl-noise">
      <Segmented
        label="Zoom"
        value={zoom}
        onChange={setZoom}
        options={[
          { value: 'wide', label: 'Wide' },
          { value: 'zoom', label: 'Zoomed in' },
        ]}
      />
      <div className="dl-noise__rows">
        {rows.map((r) => (
          <div key={r.k} className="dl-noise__row">
            <p className="dl-noise__label">
              <b>{r.k}</b> {r.k === '1' ? 'example' : 'examples'}
            </p>
            <svg viewBox={`0 0 ${W} 14`} className="dl-noise__svg" role="img" aria-label={`200 gradient estimates from batches of ${r.k}. Spread ${r.sd.toFixed(4)}.`}>
              <line x1="2" y1="7" x2="98" y2="7" stroke={palette.ruleStrong} />
              <line x1={X(BATCH_GRADS.full)} y1="0" x2={X(BATCH_GRADS.full)} y2="14" stroke={palette.accent} strokeWidth="1.5" />
              {r.vals.map((g, i) => {
                const out = Math.abs(g) > range
                return (
                  <circle
                    key={i}
                    cx={Math.max(2, Math.min(98, X(g)))}
                    cy={2.5 + ((i * 37) % 10) * 1.0}
                    r="0.55"
                    fill={out ? palette.faint : palette.v}
                    fillOpacity={out ? 0.5 : 0.8}
                  />
                )
              })}
            </svg>
            <p className="dl-noise__sd">spread {r.sd.toFixed(4)}</p>
          </div>
        ))}
      </div>
      <p className="dl-noise__axis">
        <span>−{range}</span>
        <span style={{ color: palette.accent }}>true gradient: {fmt(BATCH_GRADS.full, 4)}</span>
        <span>+{range}</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The learning rate on a bowl that is steep one way and shallow the other
// ---------------------------------------------------------------------------

const A = 1
const B = 9
const START = { x: -5, y: 1.5 }
const L2 = (x: number, y: number) => 0.5 * (A * x * x + B * y * y)
const MAX_STEPS = 60

export function DescentLab() {
  const [eta, setEta] = useState(0.05)
  const path = useMemo(() => {
    const pts = [{ x: START.x, y: START.y }]
    let { x, y } = START
    for (let i = 0; i < MAX_STEPS; i++) {
      x -= eta * A * x
      y -= eta * B * y
      pts.push({ x, y })
      if (L2(x, y) < 0.01 || L2(x, y) > 1e4) break
    }
    return pts
  }, [eta])
  const last = path[path.length - 1]
  const arrived = L2(last.x, last.y) < 0.01
  const blown = !arrived && eta * B > 2
  const bouncing = !arrived && !blown && eta * B >= 1.95
  const W = 100
  const H = 46
  const sx = (W - 8) / 13
  const X = (x: number) => W / 2 + x * sx
  const Y = (y: number) => H / 2 - y * sx
  const levels = [0.5, 2, 5, 10, 20]
  const inView = (p: { x: number; y: number }) => Math.abs(p.x) < 6.5 && Math.abs(p.y) < 3.4
  return (
    <div className="dl-lab">
      <svg className="dl-lab__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A bowl, steep up and down and shallow left and right. With step size ${eta.toFixed(2)}, ${arrived ? `the weights reach the bottom in ${path.length - 1} steps` : blown ? 'the steps bounce further and further out' : bouncing ? 'the steps jump from side to side without getting closer' : `after ${MAX_STEPS} steps the weights are still ${Math.sqrt(2 * L2(last.x, last.y)).toFixed(1)} away`}.`}>
        <clipPath id="dl-lab-clip">
          <rect x="1" y="1" width={W - 2} height={H - 2} />
        </clipPath>
        <rect x="1" y="1" width={W - 2} height={H - 2} fill="rgba(255,255,255,0.02)" stroke={palette.rule} />
        <g clipPath="url(#dl-lab-clip)">
          {levels.map((c) => (
            <ellipse key={c} cx={X(0)} cy={Y(0)} rx={Math.sqrt((2 * c) / A) * sx} ry={Math.sqrt((2 * c) / B) * sx} fill="none" stroke={palette.ruleStrong} strokeWidth="1" />
          ))}
          <polyline points={path.filter(inView).map((p) => `${X(p.x).toFixed(2)},${Y(p.y).toFixed(2)}`).join(' ')} fill="none" stroke={palette.v} strokeWidth="1.5" strokeOpacity="0.7" />
          {path.map((p, i) =>
            inView(p) ? <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={i === 0 ? 1.3 : 0.8} fill={i === 0 ? palette.ink : palette.v} /> : null,
          )}
        </g>
        <circle cx={X(0)} cy={Y(0)} r="1.2" fill="none" stroke={palette.accent} strokeWidth="1.5" />
      </svg>
      <Slider label="Step size (learning rate)" value={eta} min={0.01} max={0.24} step={0.01} onChange={setEta} format={(v) => fmt(v, 2)} />
      <p className={cx('dl-lab__result', arrived && 'is-ok', (blown || bouncing) && 'is-bad')} aria-live="polite">
        {arrived ? (
          <>
            Reached the bottom in <b>{path.length - 1}</b> {path.length - 1 === 1 ? 'step' : 'steps'}.
          </>
        ) : blown ? (
          <>
            <b>Bouncing out.</b> Each step overshoots the steep direction by more than it fixed, so the loss grows.
          </>
        ) : bouncing ? (
          <>
            <b>Jumping from wall to wall</b> and hardly getting closer: the steps are on the edge of being too big.
          </>
        ) : (
          <>
            <b>Still crawling</b> after {MAX_STEPS} steps. It is the shallow direction, left and right, that is slow.
          </>
        )}
      </p>
      <p className="dl-legend">
        <span style={{ ['--c' as string]: palette.ink }}>start</span>
        <span style={{ ['--c' as string]: palette.v }}>each step</span>
        <span style={{ ['--c' as string]: palette.accent }}>the bottom</span>
      </p>
    </div>
  )
}
