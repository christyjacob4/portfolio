'use client'

// Acts 4 and 5: what happens to a signal that passes through many layers.
// DepthLab runs a deep network of random weights live (forward and backward);
// PathsLab counts the routes a gradient can take through three residual blocks;
// ClipLab shows what clipping the gradient does and does not do;
// TrainDeep shows real training runs of 20-layer networks.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Chart, Legend, type Series } from './Chart'
import { DATA, SEVEN } from './example'
import { simulate, sci, SIM_MAX_DEPTH, type Arch } from './sim'

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const tenTo = (e: number) => (e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((c) => SUP[Number(c)]).join('')}`)
const powTicks = (es: number[]) => es.map((e) => ({ v: Math.pow(10, e), label: tenTo(e) }))

/** A log axis that fits the data, at least eight decades tall, with a tick every few decades (0 is always a tick). */
function fitAxis(vals: number[]) {
  const logs = vals.filter((v) => v > 0).map((v) => Math.log10(v))
  const lo = Math.min(-4, Math.floor(Math.min(...logs)) - 1)
  const hi = Math.max(4, Math.ceil(Math.max(...logs)) + 1)
  const span = hi - lo
  const step = span <= 10 ? 2 : span <= 20 ? 4 : span <= 30 ? 6 : 12
  const es: number[] = []
  for (let e = Math.ceil(lo / step) * step; e <= hi; e += step) es.push(e)
  return { domain: [Math.pow(10, lo), Math.pow(10, hi)] as [number, number], ticks: powTicks(es) }
}

function verdict(x: number): { text: string; tone: 'bad' | 'ok' } {
  if (x < 0.01) return { text: 'vanished', tone: 'bad' }
  if (x > 100) return { text: 'blown up', tone: 'bad' }
  return { text: 'about right', tone: 'ok' }
}

/**
 * A deep network of random weights, run live on the 7. Drag the depth and the
 * size of the starting weights, and switch the plus sign and normalisation on
 * and off. Shows the size of the gradient at every layer going back, and the
 * size of the signal at every layer going forward.
 */
export function DepthLab({
  residual: canResidual = false,
  norm: canNorm = false,
  initialDepth = 30,
  initialGain = 0.8,
  startResidual = false,
  startNorm = false,
  startSmall = false,
}: {
  residual?: boolean
  norm?: boolean
  initialDepth?: number
  initialGain?: number
  startResidual?: boolean
  startNorm?: boolean
  startSmall?: boolean
}) {
  const [depth, setDepth] = useState(initialDepth)
  const [gain, setGain] = useState(initialGain)
  const [res, setRes] = useState(startResidual)
  const [nrm, setNrm] = useState(startNorm)
  const [small, setSmall] = useState(startSmall)
  const arch: Arch = res ? (nrm ? 'residual-norm' : 'residual') : nrm ? 'plain-norm' : 'plain'
  const r = useMemo(() => simulate(arch, depth, gain, SEVEN, res && !nrm && small), [arch, depth, gain, res, nrm, small])
  const first = r.backward[0]
  const last = r.forward[depth]
  const vb = verdict(first)
  const vf = verdict(last)
  const xs = Array.from({ length: depth + 1 }, (_, i) => i)
  const xTicks = xs.filter((i) => i === 0 || i === depth || (depth > 10 && i % 10 === 0) || (depth <= 10 && i % 2 === 0)).map((v) => ({ v }))
  const axis = fitAxis([...r.backward, ...r.forward])
  const gridStep = Math.round(Math.log10(axis.ticks[1].v / axis.ticks[0].v))
  const charts: { title: string; id: string; pts: [number, number][]; color: string }[] = [
    { title: 'Gradient going back, at each layer', id: 'back', pts: xs.map((i) => [i, r.backward[i]]), color: palette.accent },
    { title: 'Signal going forward, at each layer', id: 'fwd', pts: xs.map((i) => [i, r.forward[i]]), color: palette.text },
  ]
  return (
    <div className="rg-lab">
      <div className="rg-lab__sliders">
        <Slider label="Layers" value={depth} min={2} max={SIM_MAX_DEPTH} onChange={setDepth} />
        <Slider
          label="Starting weights (1 = standard)"
          value={gain}
          min={0.5}
          max={1.5}
          step={0.05}
          onChange={setGain}
          format={(v) => v.toFixed(2)}
        />
      </div>
      {canResidual || canNorm ? (
        <div className="rg-lab__switches">
          {canResidual ? (
            <Segmented
              label="Plus sign around each layer"
              value={res ? 'on' : 'off'}
              onChange={(v) => setRes(v === 'on')}
              options={[
                { value: 'off', label: 'No plus sign' },
                { value: 'on', label: 'Plus sign' },
              ]}
            />
          ) : null}
          {canNorm ? (
            <Segmented
              label="Normalise before each layer"
              value={nrm ? 'on' : 'off'}
              onChange={(v) => setNrm(v === 'on')}
              options={[
                { value: 'off', label: 'No normalising' },
                { value: 'on', label: 'Normalise' },
              ]}
            />
          ) : null}
          {canResidual && res && !nrm ? (
            <Segmented
              label="Size of the weights inside each plus-sign layer"
              value={small ? 'small' : 'same'}
              onChange={(v) => setSmall(v === 'small')}
              options={[
                { value: 'same', label: 'Same as other layers' },
                { value: 'small', label: 'Shrunk by √layers' },
              ]}
            />
          ) : null}
        </div>
      ) : null}
      {charts.map((c) => (
        <div className="rg-depth__chart" key={c.id}>
          <p className="rg-depth__title">
            {c.title}
            <span>{c.id === 'back' ? 'it starts at 1 on the right and flows left' : 'it starts at 1 on the left and flows right'}</span>
          </p>
          <Chart
            series={[{ id: c.id, label: '', color: c.color, points: c.pts, width: 2.5 }] as Series[]}
            xDomain={[0, depth]}
            yDomain={axis.domain}
            yLog
            xTicks={xTicks}
            yTicks={axis.ticks}
            yBand={{ from: 0.1, to: 10, label: 'about right', side: c.id === 'fwd' ? 'right' : 'left' }}
            height={185}
            leftPad={52}
            ariaLabel={`${c.title}, ${arch}, ${depth} layers, starting weights ${gain.toFixed(2)}. ${c.id === 'back' ? `The first layer gets ${sci(first)} of the output gradient.` : `The signal at the last layer is ${sci(last)} times the input.`}`}
          >
            {({ x, y }) => (
              <circle cx={c.id === 'back' ? x(0) : x(depth)} cy={y(c.id === 'back' ? first : last)} r="5" fill={c.color} stroke="#09090b" strokeWidth="1.5" />
            )}
          </Chart>
        </div>
      ))}
      <p className="rg-depth__x">Layer number (0 is the input). The up-and-down scale is logarithmic and stretches to fit as you drag: each gridline is {tenTo(gridStep)} times the one below it.</p>
      <div className="rg-gap__cards two" aria-live="polite">
        <div className="rg-stat">
          <span>Gradient that reaches layer 1</span>
          <strong style={{ color: vb.tone === 'ok' ? palette.accent : palette.warn }}>{sci(first)}</strong>
          <em className={cx(vb.tone === 'bad' && 'is-bad')}>{vb.text}, compared with 1 at the output</em>
        </div>
        <div className="rg-stat">
          <span>Signal size at the last layer</span>
          <strong style={{ color: vf.tone === 'ok' ? palette.accent : palette.warn }}>{sci(last)}</strong>
          <em className={cx(vf.tone === 'bad' && 'is-bad')}>{vf.text}, compared with 1 at the input</em>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Gradient clipping
// ---------------------------------------------------------------------------

/** A 30-layer network with weights a little too big or a little too small, with and without clipping the whole gradient to size 1. */
export function ClipLab() {
  const [case_, setCase] = useState<'big' | 'small'>('big')
  const [clip, setClip] = useState(false)
  const gain = case_ === 'big' ? 1.2 : 0.8
  const depth = 30
  const r = useMemo(() => simulate('plain', depth, gain, SEVEN), [gain])
  const total = Math.sqrt(r.backward.reduce((s, b) => s + b * b, 0))
  const scale = clip ? Math.min(1, 1 / total) : 1
  const pts = r.backward.map((b, i) => [i, b * scale] as [number, number])
  const biggest = Math.max(...pts.map((p) => p[1]))
  const smallest = Math.min(...pts.map((p) => p[1]))
  return (
    <div className="rg-lab">
      <div className="rg-lab__switches">
        <Segmented
          label="Starting weights"
          value={case_}
          onChange={setCase}
          options={[
            { value: 'big', label: 'A little too big (1.2)' },
            { value: 'small', label: 'A little too small (0.8)' },
          ]}
        />
        <Segmented
          label="Clipping"
          value={clip ? 'on' : 'off'}
          onChange={(v) => setClip(v === 'on')}
          options={[
            { value: 'off', label: 'No clipping' },
            { value: 'on', label: 'Clip to size 1' },
          ]}
        />
      </div>
      <Chart
        series={[{ id: 'g', label: '', color: palette.accent, points: pts, width: 2.5 }]}
        xDomain={[0, depth]}
        yDomain={[1e-5, 1e3]}
        yLog
        xTicks={[0, 10, 20, 30].map((v) => ({ v }))}
        yTicks={powTicks([-4, -2, 0, 2])}
        refY={[{ v: 1, label: 'size 1', color: palette.muted }]}
        xLabel="Layer number (30 is the output)"
        yLabel="Gradient at each layer, relative to the output"
        height={220}
        leftPad={48}
        ariaLabel={`Gradient in each of 30 layers, starting weights ${gain}, ${clip ? 'clipped to size 1' : 'not clipped'}. Largest ${sci(biggest)}, smallest ${sci(smallest)}.`}
      />
      <div className="rg-gap__cards two">
        <div className="rg-stat">
          <span>Largest gradient in any layer</span>
          <strong style={{ color: biggest > 10 ? palette.warn : palette.accent }}>{sci(biggest)}</strong>
          <em>{biggest > 10 ? 'a step this big can wreck the weights' : 'a safe size'}</em>
        </div>
        <div className="rg-stat">
          <span>Smallest gradient in any layer</span>
          <strong style={{ color: smallest < 0.01 ? palette.warn : palette.accent }}>{sci(smallest)}</strong>
          <em>{smallest < 0.01 ? 'that layer barely learns' : 'learns at a fair pace'}</em>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Three blocks: every route the gradient can take
// ---------------------------------------------------------------------------

/** Each block has its own local slope j. Without a plus sign the gradient is the product; with it, it is the sum of eight routes. */
export function PathsLab() {
  const [j, setJ] = useState([0.3, 0.2, 0.1])
  const set = (i: number, v: number) => setJ((a) => a.map((x, k) => (k === i ? v : x)))
  const routes = Array.from({ length: 8 }, (_, m) => {
    const through = [0, 1, 2].map((i) => Boolean((m >> (2 - i)) & 1))
    const value = through.reduce((p, t, i) => p * (t ? j[i] : 1), 1)
    return { through, value }
  })
  const total = routes.reduce((s, r) => s + r.value, 0)
  const plain = j[0] * j[1] * j[2]
  return (
    <div className="rg-lab">
      <div className="rg-lab__sliders rg-lab__sliders--3">
        {j.map((v, i) => (
          <Slider key={i} label={`Block ${i + 1}: its own slope`} value={v} min={0} max={1} step={0.05} onChange={(x) => set(i, x)} format={(x) => x.toFixed(2)} />
        ))}
      </div>
      <div className="rg-gap__cards two">
        <div className="rg-stat">
          <span>No plus sign: one route, through all three</span>
          <strong style={{ color: palette.warn }}>{plain.toFixed(3)}</strong>
          <em>
            {j[0].toFixed(2)} × {j[1].toFixed(2)} × {j[2].toFixed(2)}
          </em>
        </div>
        <div className="rg-stat">
          <span>With a plus sign: the sum of all eight routes</span>
          <strong style={{ color: palette.accent }}>{total.toFixed(3)}</strong>
          <em>
            (1 + {j[0].toFixed(2)}) × (1 + {j[1].toFixed(2)}) × (1 + {j[2].toFixed(2)})
          </em>
        </div>
      </div>
      <div className="rg-routes" role="table" aria-label="The eight routes from the output back to the input">
        <div className="rg-routes__head" role="row">
          <span role="columnheader">Route</span>
          <span role="columnheader">Size</span>
        </div>
        {routes.map((r, m) => {
          const skipAll = r.through.every((t) => !t)
          return (
            <div className={cx('rg-route', skipAll && 'is-skip')} role="row" key={m}>
              <span className="rg-route__steps" role="cell">
                {r.through.map((t, i) => (
                  <i key={i} className={cx('rg-chip', t ? 'is-through' : 'is-skip')}>
                    {t ? `through ×${j[i].toFixed(2)}` : 'around ×1'}
                  </i>
                ))}
              </span>
              <span className="rg-route__val" role="cell">
                <span className="rg-route__bar">
                  <i style={{ width: `${Math.min(1, r.value) * 100}%`, background: skipAll ? palette.accent : palette.muted }} />
                </span>
                <strong>{r.value.toFixed(3)}</strong>
              </span>
            </div>
          )
        })}
      </div>
      <p className="rg-rule rg-rule--small">
        “Around” means the route takes the plus sign’s shortcut past that block. The top row goes around all three blocks and always has
        size exactly 1, whatever the slopes are.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Real training runs of 20-layer networks
// ---------------------------------------------------------------------------

type DeepId = 'sigmoid' | 'plain' | 'plain_he' | 'res' | 'resnorm'
const DEEP: { id: DeepId; label: string; color: string; dashed?: boolean }[] = [
  { id: 'sigmoid', label: 'Plain, sigmoid', color: palette.warn },
  { id: 'plain', label: 'Plain, ReLU', color: palette.warn, dashed: true },
  { id: 'plain_he', label: 'Plain, ReLU, standard start', color: palette.muted },
  { id: 'res', label: 'Plus sign', color: palette.accent },
  { id: 'resnorm', label: 'Plus sign and normalising', color: palette.accent, dashed: true },
]

/** 20 layers of 64 units, trained on all of MNIST with Adam for 3 epochs. The gradient in each layer at the start, and the loss while training. */
export function TrainDeep({ only }: { only?: DeepId[] }) {
  const [view, setView] = useState<'loss' | 'grad'>('loss')
  const nets = DEEP.filter((d) => !only || only.includes(d.id))
  const stepPerPt = 25
  const lossSeries: Series[] = nets.map((n) => ({
    id: n.id,
    label: '',
    color: n.color,
    dashed: n.dashed,
    points: (DATA.DEEP[n.id].loss as readonly number[]).map((v, i) => [(i + 1) * stepPerPt, v] as [number, number]),
  }))
  const gradSeries: Series[] = nets.map((n) => ({
    id: n.id,
    label: '',
    color: n.color,
    dashed: n.dashed,
    points: (DATA.DEEP[n.id].grad_by_layer as readonly number[]).map((v, i) => [i + 1, Math.max(v, 1e-30)] as [number, number]),
  }))
  const maxStep = (DATA.DEEP.res.loss.length + 0) * stepPerPt
  return (
    <div className="rg-lab">
      <Segmented
        label="What to draw"
        value={view}
        onChange={setView}
        options={[
          { value: 'loss', label: 'Training loss' },
          { value: 'grad', label: 'Gradient per layer, at the start' },
        ]}
      />
      <Legend items={nets.map((n) => ({ label: n.label, color: n.color, dashed: n.dashed }))} />
      {view === 'loss' ? (
        <Chart
          series={lossSeries}
          xDomain={[0, maxStep]}
          yDomain={[0, 2.5]}
          xTicks={[0, 500, 1000, 1500, 2000, 2500].map((v) => ({ v }))}
          yTicks={[0, 0.5, 1, 1.5, 2, 2.3].map((v) => ({ v, label: String(v) }))}
          refY={[{ v: 2.3026, label: 'guessing: 2.30', color: palette.warn }]}
          xLabel="Training steps"
          yLabel="Loss (lower is better)"
          height={250}
          ariaLabel="Training loss of five 20-layer networks. The two plain networks with default starts stay at 2.30, which is guessing. The plain network with a standard start, and the two with plus signs, fall below 0.2."
        />
      ) : (
        <Chart
          series={gradSeries}
          xDomain={[1, 20]}
          yDomain={[1e-19, 10]}
          yLog
          xTicks={[1, 5, 10, 15, 20].map((v) => ({ v }))}
          yTicks={powTicks([-18, -12, -6, 0])}
          xLabel="Layer (20 is next to the output)"
          yLabel="Size of the gradient on the layer’s weights"
          height={250}
          ariaLabel="Size of the gradient on each of 20 layers at the start of training. In the plain networks it falls by many powers of ten towards layer 1. With plus signs it stays within a factor of ten of 1."
        />
      )}
      <p className="rg-rule rg-rule--small">
        {view === 'loss'
          ? 'Each line is the mean of three runs. 938 steps make one pass over the 60,000 digits.'
          : 'Each line is the mean of five networks, measured on one batch of 256 digits before any training.'}
      </p>
    </div>
  )
}
