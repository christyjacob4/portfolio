'use client'

// Act 3: what Adam keeps inside, and why it needs the correction.
//  - PixelSteps: real step sizes of plain gradient descent and Adam for every pixel's weights (real training run).
//  - AdamInside: Adam running down the valley with its running averages visible.
//  - BiasLab: the first steps of Adam with a steady slope, with and without the correction.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { Chart } from './Chart'
import { PIX_ADAM, PIX_GRAD, PIX_SGD, PIX_ON } from './data-pixels'
import { adamSteps, simAdam, simSGD, START, STEPS } from './example'
import { OPT_COLOR, ValleyCanvas, type CanvasSeries } from './Valley'

// ---------------------------------------------------------------------------
// The real pixel maps
// ---------------------------------------------------------------------------

const CENTRE = 14 * 28 + 14
const RARE = 15 * 28 + 26

type MapId = 'grad' | 'sgd' | 'adam'
const MAPS: { id: MapId; title: string; data: number[]; what: string }[] = [
  { id: 'grad', title: 'Size of the slope', data: PIX_GRAD, what: 'how big the slope is, on average' },
  { id: 'sgd', title: 'Step of gradient descent', data: PIX_SGD, what: 'how far plain gradient descent moves these weights' },
  { id: 'adam', title: 'Step of Adam', data: PIX_ADAM, what: 'how far Adam moves these weights' },
]

function PixelMap({ data, scale }: { data: number[]; scale: number }) {
  // Brightness follows the logarithm of the size, over three powers of ten below the biggest value.
  const max = scale
  return (
    <svg viewBox="0 0 28 28" className="op-pixmap" role="img" aria-hidden="true" shapeRendering="crispEdges">
      {data.map((v, i) => {
        const x = i % 28
        const y = Math.floor(i / 28)
        const f = v > 0 ? Math.max(0, Math.min(1, 1 + Math.log10(v / max) / 3)) : -1
        return <rect key={i} x={x} y={y} width="1" height="1" fill={f < 0 ? 'rgba(255,255,255,0.025)' : f < 0.02 ? 'rgba(255,255,255,0.045)' : `rgba(74,222,128,${(0.1 + f * 0.85).toFixed(3)})`} />
      })}
      <rect x={CENTRE % 28} y={Math.floor(CENTRE / 28)} width="1" height="1" fill="none" stroke={palette.q} strokeWidth="0.35" />
      <rect x={RARE % 28} y={Math.floor(RARE / 28)} width="1" height="1" fill="none" stroke={palette.warn} strokeWidth="0.35" />
    </svg>
  )
}

const sci = (v: number) => {
  if (v === 0) return '0'
  const e = Math.floor(Math.log10(v))
  const m = v / 10 ** e
  return (
    <>
      <b>{m.toFixed(1)}</b>
      <small>× 10{'⁻'}{String(-e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}</small>
    </>
  )
}

/** Real training data: how far each pixel's weights move under gradient descent and under Adam. */
export function PixelSteps() {
  const [which, setWhich] = useState<MapId>('sgd')
  const [box, width] = useWidth<HTMLDivElement>(320)
  const wide = width >= 520
  const max = useMemo(() => Math.max(...PIX_SGD, ...PIX_ADAM), [])
  const maxGrad = useMemo(() => Math.max(...PIX_GRAD), [])
  const shown = wide ? MAPS : MAPS.filter((m) => m.id === which)
  const rows = [
    { name: 'Centre pixel', tone: palette.q, i: CENTRE, note: 'lit in 66% of training images' },
    { name: 'Edge pixel', tone: palette.warn, i: RARE, note: `lit in ${(PIX_ON[RARE] * 100).toFixed(1)}% of them` },
  ]
  return (
    <div ref={box} className="op-pixels">
      {!wide ? (
        <Segmented label="Map" value={which} onChange={setWhich} options={[{ value: 'grad', label: 'Slope' }, { value: 'sgd', label: 'Gradient descent' }, { value: 'adam', label: 'Adam' }]} />
      ) : null}
      <div className="op-pixels__maps" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }}>
        {shown.map((m) => (
          <figure key={m.id} className="op-pixels__map">
            <PixelMap data={m.data} scale={m.id === 'grad' ? maxGrad : max} />
            <figcaption>
              <b>{m.title}</b>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="op-pixels__key">
        Brighter is bigger, on a scale of three powers of ten. Dark grey squares: weights that did not move in these 200 steps, because that pixel was 0 in every image. Squares outlined in <span style={{ color: palette.q }}>amber</span> and <span style={{ color: palette.warn }}>red</span> are the two pixels below.
      </p>
      <div className="op-grid" role="table" aria-label="The two outlined pixels compared">
        <div className="op-grid__row op-grid__row--head" role="row">
          <span role="columnheader">Weights from</span>
          <span role="columnheader">Slope</span>
          <span role="columnheader">Gradient descent step</span>
          <span role="columnheader">Adam step</span>
        </div>
        {rows.map((r) => (
          <div key={r.name} className="op-grid__row" role="row">
            <span role="rowheader" className="op-grid__name">
              <span style={{ color: r.tone }}>{r.name}</span>
              <small>{r.note}</small>
            </span>
            {[PIX_GRAD[r.i], PIX_SGD[r.i], PIX_ADAM[r.i]].map((v, k) => (
              <span key={k} role="cell" className="op-grid__num">
                {sci(v)}
              </span>
            ))}
          </div>
        ))}
        <div className="op-grid__row op-grid__row--total" role="row">
          <span role="rowheader" className="op-grid__name">
            Centre ÷ edge
          </span>
          <span role="cell" className="op-grid__num">
            <b>{Math.round(PIX_GRAD[CENTRE] / PIX_GRAD[RARE]).toLocaleString('en-US')}×</b>
          </span>
          <span role="cell" className="op-grid__num">
            <b>{Math.round(PIX_SGD[CENTRE] / PIX_SGD[RARE]).toLocaleString('en-US')}×</b>
          </span>
          <span role="cell" className="op-grid__num is-ok">
            <b>{(PIX_ADAM[CENTRE] / PIX_ADAM[RARE]).toFixed(1)}×</b>
          </span>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Adam inside
// ---------------------------------------------------------------------------

const signedBar = (v: number, max: number) => ({ width: `${Math.min(50, (Math.abs(v) / max) * 50)}%`, [v >= 0 ? 'left' : 'right']: '50%' })

function Num(v: number) {
  const a = Math.abs(v)
  const s = a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1) : a >= 1 ? a.toFixed(2) : a >= 0.01 ? a.toFixed(3) : a.toFixed(4)
  return (v < 0 ? '−' : '') + s
}

/** Adam on the valley with its two running averages visible, one step at a time. */
const STEP_MAP = [1, 2, 5, 15, 40]

export function AdamInside() {
  const st = useStep(0)
  const driven = st.source !== 'none'
  const [eta, setEta] = useState(0.4)
  const [n, setN] = useState(8)
  const { path, states } = useMemo(() => simAdam(eta, STEPS), [eta])
  const ghost = useMemo(() => simSGD(0.018), [])
  const i = driven ? STEP_MAP[Math.min(st.step, STEP_MAP.length - 1)] : Math.min(n, states.length)
  const s = states[i - 1]
  const series: CanvasSeries[] = [
    { id: 'ghost', label: 'Gradient descent', color: OPT_COLOR.sgd, path: ghost, faint: true },
    { id: 'adam', label: 'Adam', color: OPT_COLOR.adam, path, shape: 'diamond' },
  ]
  const rows = [
    { k: 'g', name: 'Slope now', sub: 'g', v: s.g, max: Math.max(Math.abs(s.g[0]), Math.abs(s.g[1])) },
    { k: 'm', name: 'Direction memory', sub: 'average of recent slopes, m̂', v: s.mhat, max: Math.max(Math.abs(s.mhat[0]), Math.abs(s.mhat[1])) },
    { k: 'v', name: 'Size memory', sub: 'typical size of recent slopes, √v̂', v: [Math.sqrt(s.vhat[0]), Math.sqrt(s.vhat[1])] as [number, number], max: Math.max(Math.sqrt(s.vhat[0]), Math.sqrt(s.vhat[1])) },
    { k: 's', name: 'Step taken', sub: 'step size × m̂ ÷ √v̂', v: [-s.step[0], -s.step[1]] as [number, number], max: Math.max(Math.abs(s.step[0]), Math.abs(s.step[1])) },
  ]
  return (
    <div className={cx('op-lab', 'op-inside', driven && 'is-driven')}>
      <ValleyCanvas series={series} t={i} label={`Adam after ${i} steps. The two weights take steps of similar size even though their slopes differ by a factor of ${Math.round(Math.abs(s.g[1] / s.g[0]))}.`} />
      {driven ? null : (
        <div className="op-controls op-controls--two">
          <Slider label="Step number" value={i} min={1} max={60} step={1} onChange={setN} format={(x) => String(x)} />
          <Slider label="Adam step size" value={eta} min={0.1} max={1} step={0.05} onChange={setEta} format={(x) => x.toFixed(2)} />
        </div>
      )}
      <div className="op-inside__grid" role="table" aria-label={`Adam's numbers at step ${i}`}>
        <div className="op-inside__head" role="row">
          <span role="columnheader" className="op-inside__now">
            {driven ? <>Step <b>{i}</b></> : null}
          </span>
          <span role="columnheader">Along the valley</span>
          <span role="columnheader">Across the valley</span>
        </div>
        {rows.map((r) => (
          <div key={r.k} className={cx('op-inside__row', r.k === 's' && 'is-step')} role="row">
            <span className="op-inside__name" role="rowheader">
              <b>{r.name}</b>
              <small>{r.sub}</small>
            </span>
            {[0, 1].map((c) => (
              <span key={c} className="op-inside__cell" role="cell">
                <span className="op-inside__bar">
                  <i style={{ ...signedBar(r.v[c], r.max), background: r.k === 'v' ? palette.text : r.k === 's' ? palette.accent : palette.muted }} />
                </span>
                <em>{Num(r.v[c])}</em>
              </span>
            ))}
          </div>
        ))}
      </div>
      {driven ? null : <p className="op-note">Each row is drawn to its own scale, so the two bars in a row can be compared. The slopes differ by {Math.round(Math.abs(s.g[1] / s.g[0]))} times. The steps differ by {(Math.max(Math.abs(s.step[0]), Math.abs(s.step[1])) / Math.max(1e-12, Math.min(Math.abs(s.step[0]), Math.abs(s.step[1])))).toFixed(1)} times.</p>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bias correction
// ---------------------------------------------------------------------------

const TMAX = 3000
const GRADS = Array.from({ length: TMAX }, () => 1)

/** A steady slope of 1 for thousands of steps: how big is Adam's step with and without the correction? */
export function BiasLab() {
  const [lt, setLt] = useState(0)
  const t = Math.max(1, Math.round(10 ** lt))
  const raw = useMemo(() => adamSteps(GRADS, false), [])
  const fix = useMemo(() => adamSteps(GRADS, true), [])
  const ts = useMemo(() => {
    const out: number[] = []
    for (let k = 0; k <= 60; k++) out.push(Math.max(1, Math.round(10 ** ((k / 60) * Math.log10(TMAX)))))
    return Array.from(new Set(out))
  }, [])
  const a = raw[t - 1]
  const b = fix[t - 1]
  const b1 = 1 - 0.9 ** t
  const b2 = 1 - 0.999 ** t
  return (
    <div className="op-bias">
      <ul className="op-legend">
        <li>
          <i className="op-key" style={{ background: palette.warn }} /> Without the correction
        </li>
        <li>
          <i className="op-key" style={{ background: palette.accent }} /> With it
        </li>
      </ul>
      <Chart
        series={[
          { id: 'raw', label: 'Without the correction', color: palette.warn, points: ts.map((x) => [x, raw[x - 1].step]) },
          { id: 'fix', label: 'With it', color: palette.accent, points: ts.map((x) => [x, fix[x - 1].step]) },
        ]}
        xDomain={[1, TMAX]}
        yDomain={[0, 7]}
        xLog
        xTicks={[{ v: 1 }, { v: 10 }, { v: 100 }, { v: 1000, label: '1000' }]}
        yTicks={[0, 1, 2, 3, 4, 5, 6, 7].map((v) => ({ v }))}
        xLabel="step number (the slope is 1 every time)"
        marker={{ x: t, label: `step ${t}` }}
        height={230}
        aria="Adam's step size in units of the step size setting, for a steady slope of 1. With the correction it is exactly 1 at every step. Without it, it is 3.2 at step 1, rises to about 6.6 around step 12, and is still 1.3 at step 1000."
      />
      <p className="op-sub">Step taken, as a multiple of the step size you set. The right size is 1.</p>
      <Slider label="Look at step" value={lt} min={0} max={Math.log10(TMAX)} step={0.01} onChange={setLt} format={() => String(t)} />
      <div className="op-bias__calc">
        <div>
          <h4>Without the correction</h4>
          <p>
            m = {a.m.toFixed(3)} <small>(should be 1)</small>
          </p>
          <p>
            v = {a.v.toFixed(4)} <small>(should be 1)</small>
          </p>
          <p className="is-total">
            step = m ÷ √v = <b>{a.step.toFixed(2)}</b>
          </p>
        </div>
        <div>
          <h4>With it</h4>
          <p>
            m ÷ {b1.toFixed(3)} = {b.mh.toFixed(3)}
          </p>
          <p>
            v ÷ {b2.toFixed(4)} = {b.vh.toFixed(3)}
          </p>
          <p className="is-total">
            step = m̂ ÷ √v̂ = <b>{b.step.toFixed(2)}</b>
          </p>
        </div>
      </div>
    </div>
  )
}
