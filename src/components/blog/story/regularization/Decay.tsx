'use client'

// Act 2: weight decay. A weight that shrinks by a fixed share at every step,
// a wiggly fit that smooths as the penalty grows, and the real first-layer weights
// of the network after 100 epochs with and without decay.

import React, { useEffect, useRef, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Chart, Legend } from './Chart'
import { DATA, decodeWeights } from './example'
import { fitPoints, ridgeFit, truthAt } from './sim'
import { NEVER_MASK } from './data'

const TRAIN = palette.k
const TEST = palette.q

// ---------------------------------------------------------------------------
// One weight, step by step
// ---------------------------------------------------------------------------

const LR = 0.1

/** Two weights with decay: one the data never pushes, one the data keeps pushing up. Computed live. */
export function DecayWalk() {
  const [wd, setWd] = useState(0.05)
  const [pull, setPull] = useState(0.03)
  const steps = 300
  const f = 1 - LR * wd
  const a: [number, number][] = []
  const b: [number, number][] = []
  let wa = 1
  let wb = 1
  for (let t = 0; t <= steps; t++) {
    a.push([t, wa])
    b.push([t, wb])
    wa = wa * f
    wb = wb * f + LR * pull
  }
  const eq = wd > 0 ? pull / wd : Infinity
  const at = (s: [number, number][], t: number) => s[t][1]
  return (
    <div className="rg-lab">
      <p className="rg-rule">
        Every step, every weight: <strong>w ← w × (1 − {LR} × {wd.toFixed(3)}) = w × {f.toFixed(4)}</strong>
        {pull > 0 ? <span>, and weight B also gains {(LR * pull).toFixed(4)} from the data</span> : null}
      </p>
      <Legend
        items={[
          { label: 'Weight A: the data never pushes it', color: palette.warn },
          { label: 'Weight B: the data keeps pushing it up', color: palette.accent },
        ]}
      />
      <Chart
        series={[
          { id: 'a', label: '', color: palette.warn, points: a },
          { id: 'b', label: '', color: palette.accent, points: b },
        ]}
        xDomain={[0, steps]}
        yDomain={[0, 1.2]}
        xTicks={[0, 50, 100, 150, 200, 250, 300].map((v) => ({ v }))}
        yTicks={[0, 0.5, 1].map((v) => ({ v, label: String(v) }))}
        xLabel="Steps"
        yLabel="Weight"
        refY={eq <= 1.2 && pull > 0 ? [{ v: eq, label: `B settles at ${eq.toFixed(2)}`, color: palette.accent }] : []}
        height={220}
        ariaLabel={`Two weights over 300 steps with decay ${wd.toFixed(3)}. Weight A falls from 1 to ${at(a, steps).toFixed(3)}. Weight B ends at ${at(b, steps).toFixed(2)}.`}
      />
      <div className="rg-lab__sliders">
        <Slider label="Decay" value={wd} min={0} max={0.2} step={0.005} onChange={setWd} format={(v) => v.toFixed(3)} />
        <Slider label="Push from the data on B" value={pull} min={0} max={0.06} step={0.002} onChange={setPull} format={(v) => v.toFixed(3)} />
      </div>
      <div className="rg-gap__cards">
        <div className="rg-stat">
          <span>Weight A after 100 steps</span>
          <strong style={{ color: palette.warn }}>{at(a, 100).toFixed(3)}</strong>
          <em>{f.toFixed(4)} per step, 100 steps</em>
        </div>
        <div className="rg-stat">
          <span>Weight A after 300</span>
          <strong style={{ color: palette.warn }}>{at(a, 300).toFixed(3)}</strong>
          <em>never reaches 0, only nears it</em>
        </div>
        <div className="rg-stat">
          <span>Weight B after 300</span>
          <strong style={{ color: palette.accent }}>{at(b, 300).toFixed(3)}</strong>
          <em>{wd > 0 && pull > 0 ? `heads for push ÷ decay = ${eq.toFixed(2)}` : 'no push, or no decay'}</em>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// A wiggly fit that smooths as the penalty grows
// ---------------------------------------------------------------------------

const lambdaAt = (i: number) => (i === 0 ? 0 : Math.pow(10, -5 + ((i - 1) / 29) * 6))
function lambdaLabel(l: number): string {
  if (l === 0) return '0, no penalty'
  return String(Number(l.toPrecision(1)))
}

/** A degree-9 polynomial fitted to 12 noisy points, with a penalty on the size of its weights. */
export function RidgeFit() {
  const [i, setI] = useState(0)
  const lam = lambdaAt(i)
  const fit = ridgeFit(lam)
  const { x, y, tx, ty } = fitPoints()
  const truth = Array.from({ length: 101 }, (_, k) => [k / 100, truthAt(k / 100)] as [number, number])
  return (
    <div className="rg-lab">
      <Legend
        items={[
          { label: 'The 12 points it fits', color: TRAIN },
          { label: '40 new points', color: TEST },
          { label: 'The rule behind them', color: palette.muted, dashed: true },
          { label: 'The fit', color: palette.accent },
        ]}
      />
      <Chart
        series={[
          { id: 'truth', label: '', color: palette.muted, points: truth, dashed: true, width: 1.5 },
          { id: 'fit', label: '', color: palette.accent, points: fit.curve, width: 2.5 },
        ]}
        xDomain={[0, 1]}
        yDomain={[-1.8, 1.8]}
        yTicks={[-1, 0, 1].map((v) => ({ v, label: String(v) }))}
        height={230}
        leftPad={32}
        ariaLabel={`A degree 9 curve fitted to 12 points with penalty ${lambdaLabel(lam)}. Error on the 12 points ${fit.train.toFixed(3)}, error on 40 new points ${fit.test.toFixed(3)}, size of the weights ${fit.size.toFixed(1)}.`}
      >
        {({ x: px, y: py }) => (
          <g>
            {tx.map((v, k) => (
              <circle key={`t${k}`} cx={px(v)} cy={py(ty[k])} r="2.6" fill={withAlpha(TEST, 0.75)} />
            ))}
            {x.map((v, k) => (
              <circle key={`x${k}`} cx={px(v)} cy={py(y[k])} r="4.6" fill={TRAIN} stroke="#09090b" strokeWidth="1.5" />
            ))}
          </g>
        )}
      </Chart>
      <Slider label="Penalty on large weights" value={i} min={0} max={30} step={1} onChange={setI} format={() => lambdaLabel(lam)} />
      <div className="rg-gap__cards">
        <div className="rg-stat">
          <span>Error on the 12 points</span>
          <strong style={{ color: TRAIN }}>{fit.train.toFixed(3)}</strong>
          <em>what it studied</em>
        </div>
        <div className="rg-stat">
          <span>Error on 40 new points</span>
          <strong style={{ color: TEST }}>{fit.test.toFixed(3)}</strong>
          <em>what matters</em>
        </div>
        <div className="rg-stat">
          <span>Size of the weights</span>
          <strong>{fit.size < 100 ? fit.size.toFixed(1) : Math.round(fit.size)}</strong>
          <em>square root of the sum of squares</em>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The real first-layer weights, as pictures
// ---------------------------------------------------------------------------

function Tile({ values, label, mask, only }: { values: number[]; label: string; mask?: boolean; only?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(28, 28)
    const pos = [74, 222, 128]
    const neg = [224, 122, 184]
    for (let k = 0; k < 784; k++) {
      let r = 255
      let g = 255
      let b = 255
      let a = 0
      if (mask) {
        a = values[k] > 0 ? 0.5 : 0.06
        r = g = b = 200
      } else {
        const v = only && !mask_[k] ? 0 : values[k]
        const t = Math.min(1, Math.abs(v) * (only ? 7 : 1.15))
        const col = v >= 0 ? pos : neg
        ;[r, g, b] = col
        a = 0.04 + t * 0.96
      }
      img.data[k * 4] = r
      img.data[k * 4 + 1] = g
      img.data[k * 4 + 2] = b
      img.data[k * 4 + 3] = Math.round(a * 255)
    }
    ctx.putImageData(img, 0, 0)
  }, [values, mask, only])
  return <canvas ref={ref} width={28} height={28} className="rg-tile" role="img" aria-label={label} />
}

const UNITS = 6
const mask_ = NEVER_MASK.split('').map(Number)

/** Six hidden units' weights, drawn as pictures, at the start and after 100 epochs with and without decay. */
export function WeightPictures() {
  const [only, setOnly] = useState(true)
  const rows: { id: 'init' | 'none' | 'decay'; title: string; note: string }[] = [
    { id: 'init', title: 'At the start', note: 'random numbers' },
    { id: 'none', title: 'After 100 epochs, no decay', note: '' },
    { id: 'decay', title: 'After 100 epochs, with decay', note: '' },
  ]
  const rms = DATA.NEVER_LIT_RMS
  const size: Record<string, number> = { init: rms.init, none: rms.none, decay: rms.decay }
  return (
    <div className="rg-lab rg-wp">
      <Segmented
        label="Which weights to draw"
        value={only ? 'never' : 'all'}
        onChange={(v) => setOnly(v === 'never')}
        options={[
          { value: 'never', label: 'Only the never-lit pixels' },
          { value: 'all', label: 'All the weights' },
        ]}
      />
      <div className="rg-wp__grid">
        {rows.map((r) => (
          <div className="rg-wp__row" key={r.id}>
            <p className="rg-wp__title">
              {r.title}
              <span>
                size on the {DATA.NEVER_LIT} never-lit pixels: <strong className={cx(r.id === 'decay' && 'is-good')}>{size[r.id].toFixed(3)}</strong>
              </span>
            </p>
            <div className="rg-wp__tiles">
              {Array.from({ length: UNITS }, (_, u) => (
                <Tile key={u} only={only} values={decodeWeights(DATA.WEIGHTS[r.id][u])} label={`Weights of hidden unit ${u + 1}, ${r.title.toLowerCase()}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="rg-wp__key">
        <Tile values={mask_} mask label="The pixels that are black in all 1,000 training digits" />
        <p>
          <strong>Light tile:</strong> the 175 pixels that are black in all 1,000 training digits. No weight on them ever gets a
          gradient.
        </p>
        <p className="rg-wp__legend">
          <i style={{ background: palette.accent }} /> weight above zero <i style={{ background: palette.v }} /> below zero
        </p>
      </div>
    </div>
  )
}
