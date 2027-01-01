'use client'

// Real training runs of the digit network (784-128-10, batch 64, 5 epochs, the same starting
// weights every time), recorded by train_optimizers.py. Nothing here is made up.

import React, { useMemo, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { Chart, type ChartSeries } from './Chart'
import { CURVES, FIRST400, FINALS, SWEEP } from './data-runs'

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length

export const RUN_INFO: Record<string, { name: string; short: string; color: string }> = {
  sgd: { name: 'Gradient descent, step size 0.01', short: 'Gradient descent', color: palette.k },
  momentum: { name: 'Momentum 0.9, step size 0.01', short: 'Momentum', color: palette.q },
  adam: { name: 'Adam, step size 0.001', short: 'Adam', color: palette.v },
  adamw: { name: 'AdamW, step size 0.001', short: 'AdamW', color: palette.accent },
}

const errPts = (id: string): [number, number][] => CURVES[id].map((r) => [r[0], Math.max(0.5, 100 - r[3])])
const lossPts = (id: string): [number, number][] => CURVES[id].map((r) => [r[0], r[1]])

const STEP_TICKS = [1, 10, 100, 1000].map((v) => ({ v, label: v === 1 ? '1' : v.toLocaleString('en-US') }))
const EPOCH = 938

/** The opening: two real runs, unnamed until the reader has answered. */
export function TwoRuns({ named = false }: { named?: boolean }) {
  const resolved = useResolved('open-line')
  const known = named || resolved
  const fa = FINALS.sgd[0]
  const fb = FINALS.adam[0]
  return (
    <div className="op-two">
      <Chart
        series={[
          { id: 'a', label: 'Run A', color: palette.k, points: errPts('sgd'), endLabel: 'above' },
          { id: 'b', label: 'Run B', color: palette.v, points: errPts('adam'), endLabel: 'below' },
        ]}
        xDomain={[1, 4690]}
        yDomain={[1, 100]}
        xLog
        yLog
        xTicks={[...STEP_TICKS, { v: 4690, label: '' }]}
        yTicks={[{ v: 1 }, { v: 3 }, { v: 10 }, { v: 30 }, { v: 100 }]}
        xLabel="training step (938 steps make one epoch)"
        height={250}
        padLeft={34}
        aria="Test images each run gets wrong, out of 100, as training goes on. Run A ends at about 8.6 wrong out of 100. Run B ends at about 2.7."
      />
      <p className="op-sub">Test images wrong, out of 100. Lower is better.</p>
      <div className="op-two__ends">
        <p>
          <i className="op-key" style={{ background: palette.k }} />
          <b>Run A</b> ends at {fa.toFixed(1)}% correct{known ? <span className="op-two__what">plain gradient descent, step size 0.01</span> : null}
        </p>
        <p>
          <i className="op-key" style={{ background: palette.v }} />
          <b>Run B</b> ends at {fb.toFixed(1)}% correct{known ? <span className="op-two__what">Adam, step size 0.001</span> : null}
        </p>
      </div>
    </div>
  )
}

type Metric = 'err' | 'loss'

/** Real curves for any set of runs. */
export function RunCurves({ runs = ['sgd', 'momentum', 'adam'] }: { runs?: string[] }) {
  const [metric, setMetric] = useState<Metric>('err')
  const series: ChartSeries[] = runs.map((id) => ({
    id,
    label: RUN_INFO[id].short,
    color: RUN_INFO[id].color,
    points: metric === 'err' ? errPts(id) : lossPts(id),
    endLabel: undefined,
  }))
  return (
    <div className="op-runs">
      <Segmented label="What to plot" value={metric} onChange={setMetric} options={[{ value: 'err', label: 'Test mistakes' }, { value: 'loss', label: 'Training loss' }]} />
      <ul className="op-legend">
        {runs.map((id) => (
          <li key={id}>
            <i className="op-key" style={{ background: RUN_INFO[id].color }} />
            {RUN_INFO[id].name}
          </li>
        ))}
      </ul>
      <Chart
        series={series}
        xDomain={[1, 4690]}
        yDomain={metric === 'err' ? [1, 100] : [0.03, 3]}
        xLog
        yLog
        xTicks={[...STEP_TICKS]}
        yTicks={metric === 'err' ? [{ v: 1 }, { v: 3 }, { v: 10 }, { v: 30 }, { v: 100 }] : [{ v: 0.03 }, { v: 0.1 }, { v: 0.3 }, { v: 1 }, { v: 3 }]}
        xLabel="training step"
        height={250}
        padLeft={36}
        aria={`Real training runs of the digit network for ${runs.map((r) => RUN_INFO[r].short).join(', ')}.`}
      />
      <p className="op-sub">{metric === 'err' ? 'Test images wrong, out of 100. Lower is better.' : 'Training loss, averaged over the last 50 batches. Lower is better.'}</p>
    </div>
  )
}

const ROWS: { id: string; label: string; key: string; note: string }[] = [
  { id: 'sgd', label: 'Gradient descent', key: 'sgd', note: 'step size 0.01' },
  { id: 'momentum', label: '+ momentum', key: 'momentum', note: '0.9' },
  { id: 'adam', label: 'Adam', key: 'adam', note: 'step size 0.001' },
  { id: 'adamw', label: 'AdamW', key: 'adamw', note: 'weight decay 0.01' },
  { id: 'cos', label: '+ cosine schedule', key: 'adamw_cos', note: 'step size 0.001, to zero' },
  { id: 'cos10', label: 'Same, but peak step size 0.01', key: 'w10_cos', note: 'cosine to zero' },
]

/** Final test accuracy of each step on the ladder: the mean of three runs, and each run. */
export function Scoreboard({ upTo = 3 }: { upTo?: number }) {
  const rows = ROWS.slice(0, upTo)
  const lo = 90
  const hi = 99
  const fin = (k: string) => FINALS[k]
  return (
    <div className="op-score">
      <div className="op-score__rows" role="img" aria-label={`Test accuracy after five epochs, mean of three runs: ${rows.map((r) => `${r.label} ${mean(fin(r.key)).toFixed(1)}%`).join(', ')}.`}>
        {rows.map((r) => {
          const m = mean(fin(r.key))
          return (
            <div key={r.id} className="op-score__row">
              <span className="op-score__name">
                {r.label}
                <small>{r.note}</small>
              </span>
              <span className="op-score__bar">
                <i style={{ width: `${((m - lo) / (hi - lo)) * 100}%` }} />
                {fin(r.key).map((v, i) => (
                  <b key={i} className="op-score__dot" style={{ left: `${((v - lo) / (hi - lo)) * 100}%` }} />
                ))}
              </span>
              <span className="op-score__num">{m.toFixed(1)}%</span>
            </div>
          )
        })}
      </div>
      <p className="op-note">
        Each bar is the mean of three runs that differ only in the starting weights and the shuffling. The three dots are the runs. The axis starts at {lo}%, not at zero.
      </p>
    </div>
  )
}

const FAM: { id: 'sgd' | 'momentum' | 'adam'; name: string; color: string; used: string }[] = [
  { id: 'sgd', name: 'Gradient descent', color: palette.k, used: '0.01' },
  { id: 'momentum', name: 'Momentum', color: palette.q, used: '0.01' },
  { id: 'adam', name: 'Adam', color: palette.v, used: '0.001' },
]

/** Final accuracy against step size, for each of the three, three runs each. */
export function LrSweep() {
  const series: ChartSeries[] = FAM.map((f) => ({
    id: f.id,
    label: f.name,
    color: f.color,
    dots: true,
    points: Object.entries(SWEEP[f.id])
      .map(([lr, accs]) => [Number(lr), mean(accs)] as [number, number])
      .sort((p, q) => p[0] - q[0]),
  }))
  const dots = FAM.map((f) => ({ x: Number(f.used), y: mean(SWEEP[f.id][f.used]), color: palette.ink, r: 6 }))
  return (
    <div className="op-sweep">
      <ul className="op-legend">
        {FAM.map((f) => (
          <li key={f.id}>
            <i className="op-key" style={{ background: f.color }} />
            {f.name}
          </li>
        ))}
        <li>
          <i className="op-ring" /> the setting used so far
        </li>
      </ul>
      <Chart
        series={series}
        dotsAt={dots.map((d) => ({ ...d, color: 'none' }))}
        xDomain={[0.0001, 1]}
        yDomain={[86, 98.5]}
        xLog
        xTicks={[0.0001, 0.001, 0.01, 0.1, 1].map((v) => ({ v, label: String(v) }))}
        yTicks={[88, 90, 92, 94, 96, 98].map((v) => ({ v, label: `${v}%` }))}
        xLabel="step size"
        height={260}
        padLeft={44}
        aria="Test accuracy after five epochs against step size, mean of three runs. Each of gradient descent, momentum and Adam peaks at about 97.3 to 97.5 percent, at step sizes 0.3, 0.03 and 0.001."
      />
      <p className="op-note">Adam’s best is near its default of 0.001. Gradient descent needs a step size thirty times bigger than the one we started with. Points below 86% are off the chart: Adam at 0.1 scores 71%.</p>
    </div>
  )
}

/** Real runs of AdamW with three schedules at one peak step size. */
export function ScheduleRuns() {
  const [peak, setPeak] = useState<'001' | '003' | '01'>('01')
  const set = {
    '001': { v: 0.001, c: 'adamw', cos: 'adamw_cos', wc: 'w1_warmcos' },
    '003': { v: 0.003, c: 'w3', cos: 'w3_cos', wc: 'w3_warmcos' },
    '01': { v: 0.01, c: 'w10', cos: 'w10_cos', wc: 'w10_warmcos' },
  }[peak]
  const total = 4690
  const shapes = useMemo(() => {
    const warm = 200
    const f = (t: number, kind: 'c' | 'cos' | 'wc') =>
      kind === 'c' ? 1 : kind === 'cos' ? 0.5 * (1 + Math.cos((Math.PI * t) / total)) : t < warm ? (t + 1) / warm : 0.5 * (1 + Math.cos((Math.PI * (t - warm)) / (total - warm)))
    const pts = (kind: 'c' | 'cos' | 'wc') => Array.from({ length: 160 }, (_, i) => [1 + (i / 159) * (total - 1), f((i / 159) * total, kind)] as [number, number])
    return { c: pts('c'), cos: pts('cos'), wc: pts('wc') }
  }, [])
  const colors = { c: palette.k, cos: palette.q, wc: palette.accent }
  const names = { c: 'Constant', cos: 'Cosine', wc: 'Warm-up, then cosine' }
  const key = { c: set.c, cos: set.cos, wc: set.wc }
  const kinds = ['c', 'cos', 'wc'] as const
  return (
    <div className="op-sched">
      <Segmented label="Peak step size" value={peak} onChange={setPeak} options={[{ value: '001', label: '0.001' }, { value: '003', label: '0.003' }, { value: '01', label: '0.01' }]} />
      <ul className="op-legend">
        {kinds.map((k) => (
          <li key={k}>
            <i className="op-key" style={{ background: colors[k] }} />
            {names[k]}
          </li>
        ))}
      </ul>
      <p className="op-sub">Step size over the run, as a share of the peak</p>
      <Chart
        series={kinds.map((k) => ({ id: k, label: names[k], color: colors[k], points: shapes[k], width: 2.5, opacity: k === 'wc' ? 1 : 0.85 }))}
        xDomain={[1, total]}
        yDomain={[0, 1.05]}
        xTicks={[0, 1, 2, 3, 4, 5].map((e) => ({ v: Math.max(1, e * EPOCH), label: String(e) }))}
        yTicks={[0, 0.5, 1].map((v) => ({ v }))}
        xLabel="epochs"
        height={150}
        padLeft={30}
        aria="The three schedules: constant, cosine, and a short warm-up followed by cosine."
      />
      <p className="op-sub">Test images wrong, out of 100</p>
      <Chart
        series={kinds.map((k) => ({ id: k, label: names[k], color: colors[k], points: errPts(key[k]), width: 2.5, opacity: k === 'wc' ? 1 : 0.85 }))}
        xDomain={[1, total]}
        yDomain={[1, 100]}
        xLog
        yLog
        xTicks={STEP_TICKS}
        yTicks={[{ v: 1 }, { v: 3 }, { v: 10 }, { v: 30 }, { v: 100 }]}
        xLabel="training step (log scale)"
        height={230}
        padLeft={34}
        aria="Test mistakes over training for the three schedules at one peak step size."
      />
      <div className="op-sched__ends">
        {kinds.map((k) => (
          <p key={k}>
            <i className="op-key" style={{ background: colors[k] }} />
            {names[k]}: <b>{mean(FINALS[key[k]]).toFixed(1)}%</b> correct at the end <small>(mean of {FINALS[key[k]].length} {FINALS[key[k]].length === 1 ? 'run' : 'runs'})</small>
          </p>
        ))}
      </div>
    </div>
  )
}

/** The first 400 steps of real Adam runs with a step size that is too big, with and without a warm-up. */
export function WarmupRuns() {
  const [lr, setLr] = useState<'0.1' | '0.03'>('0.1')
  const plain = FIRST400[`adam_lr${lr}`]
  const warm = FIRST400[`adam_lr${lr}_warm`]
  const smooth = (a: number[]) => a.map((_, i) => mean(a.slice(Math.max(0, i - 4), i + 1)))
  const pts = (a: number[]) => smooth(a).map((v, i) => [i + 1, v] as [number, number])
  const top = Math.max(...smooth(plain))
  const avg = (a: number[], n: number) => mean(a.slice(0, n))
  return (
    <div className="op-warm">
      <Segmented label="Peak step size" value={lr} onChange={setLr} options={[{ value: '0.1', label: '0.1' }, { value: '0.03', label: '0.03' }]} />
      <ul className="op-legend">
        <li>
          <i className="op-key" style={{ background: palette.warn }} /> Adam at {lr} from step 1
        </li>
        <li>
          <i className="op-key" style={{ background: palette.accent }} /> Adam with {lr} reached over 300 steps
        </li>
      </ul>
      <Chart
        series={[
          { id: 'p', label: 'no warm-up', color: palette.warn, points: pts(plain), width: 2.5 },
          { id: 'w', label: 'warm-up', color: palette.accent, points: pts(warm), width: 2.5 },
        ]}
        xDomain={[1, 400]}
        yDomain={[0, Math.ceil(top + 0.5)]}
        xTicks={[1, 100, 200, 300, 400].map((v) => ({ v }))}
        yTicks={Array.from({ length: Math.floor((top + 0.5) / 2) + 1 }, (_, k) => ({ v: k * 2 }))}
        hline={{ y: 2.3, label: 'loss at the start: 2.3', color: palette.muted }}
        xLabel="training step"
        height={240}
        padLeft={30}
        aria="Training loss over the first 400 steps of the digit network with Adam, with and without a warm-up. Without it the loss climbs above its starting value in the first steps."
      />
      <p className="op-sub">Training loss, smoothed over 5 batches. Lower is better.</p>
      <p className="op-note">
        Average loss over the first 20 steps: <b style={{ color: palette.warn }}>{avg(plain, 20).toFixed(1)}</b> without warm-up, <b style={{ color: palette.accent }}>{avg(warm, 20).toFixed(1)}</b> with it.
      </p>
    </div>
  )
}
