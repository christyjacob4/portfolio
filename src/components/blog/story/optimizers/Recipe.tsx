'use client'

// Act 7: a real recipe, one piece at a time (LLaMA, Touvron et al. 2023, section 2.3 and table 2),
// and the edge case: a weight that wakes up after a long silence.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Chart } from './Chart'
import { adamSteps, warmCosine } from './example'

const TOTAL = 250000 // 1.0 trillion tokens / 4 million tokens per step
const WARM = 2000
const PEAK = 3e-4

type Part = 'opt' | 'b1' | 'b2' | 'wd' | 'peak' | 'warm' | 'cos' | 'clip'
const PARTS: { id: Part; chip: string; title: string; act: string; href: string; body: React.ReactNode }[] = [
  {
    id: 'opt',
    chip: 'AdamW',
    title: 'The optimizer is AdamW',
    act: 'Acts 3 and 4',
    href: '#a-step-size-per-weight',
    body: <>A running average of the slope for direction, a running average of the squared slope for size, a step that divides one by the other, and weight decay kept out of that division.</>,
  },
  {
    id: 'b1',
    chip: 'β₁ = 0.9',
    title: 'Direction memory: the last 10 steps or so',
    act: 'Act 3',
    href: '#a-step-size-per-weight',
    body: <>The average of the slope keeps 0.9 of what it had each step, so it remembers about 1 ÷ (1 − 0.9) = 10 steps. This is Adam’s usual setting.</>,
  },
  {
    id: 'b2',
    chip: 'β₂ = 0.95',
    title: 'Size memory: the last 20 steps or so',
    act: 'Act 3',
    href: '#a-step-size-per-weight',
    body: <>Adam’s usual 0.999 remembers about 1,000 steps. 0.95 remembers about 20, so the size estimate follows recent slopes more closely. The paper states the value and gives no reason for it.</>,
  },
  {
    id: 'wd',
    chip: 'weight decay 0.1',
    title: 'Shrink every weight a little each step',
    act: 'Act 4',
    href: '#the-bug-in-adam',
    body: <>Applied to the weight itself, after and apart from Adam’s division, so every weight shrinks at the same rate. Ten times the 0.01 we used on the digit network.</>,
  },
  {
    id: 'peak',
    chip: 'peak step size 3 × 10⁻⁴',
    title: 'The biggest step size, reached after warm-up',
    act: 'Acts 1 and 6',
    href: '#the-step-size-over-time',
    body: <>3.0 × 10⁻⁴ for the 6.7 and 13 billion parameter models, 1.5 × 10⁻⁴ for the 32.5 and 65.2 billion ones. Bigger models take smaller steps.</>,
  },
  {
    id: 'warm',
    chip: 'warm-up: 2,000 steps',
    title: 'Climb from almost nothing to the peak',
    act: 'Act 6',
    href: '#the-step-size-over-time',
    body: <>For the first 2,000 steps the step size rises in a straight line. Each step then uses averages built from only a few batches, so they are best trusted a little at a time.</>,
  },
  {
    id: 'cos',
    chip: 'cosine to 10%',
    title: 'Glide down along a cosine, to a tenth of the peak',
    act: 'Act 6',
    href: '#the-step-size-over-time',
    body: <>After the climb, the step size falls along half a cosine wave and ends at 10% of the peak, not at zero.</>,
  },
  {
    id: 'clip',
    chip: 'clip at 1.0',
    title: 'Cap the size of the whole slope',
    act: 'New here',
    href: '',
    body: (
      <>
        Before the optimizer sees them, take the length of all the slopes together (every weight at once). If it is more than 1.0, shrink every slope by the same factor until it is exactly 1.0. The direction stays the same; one
        freak batch cannot throw the weights far.
      </>
    ),
  },
]

/** LLaMA's recipe as one line of pieces; pick a piece to see what it is and which act explained it. */
export function RecipeLine() {
  const [sel, setSel] = useState<Part>('opt')
  const part = PARTS.find((p) => p.id === sel)!
  const pts = useMemo(() => {
    const out: [number, number][] = []
    for (let i = 0; i <= 300; i++) {
      const s = i < 40 ? (i / 40) * 6000 : 6000 + ((i - 40) / 260) * (TOTAL - 6000)
      out.push([s, (PEAK * warmCosine(s, TOTAL, WARM, 0.1)) * 1e4])
    }
    return out
  }, [])
  const zoom = sel === 'warm'
  const zpts = useMemo(() => Array.from({ length: 121 }, (_, i) => [(i / 120) * 6000, PEAK * warmCosine((i / 120) * 6000, TOTAL, WARM, 0.1) * 1e4] as [number, number]), [])
  const bands = zoom ? [{ from: 0, to: WARM, label: 'warm-up', color: 'rgba(74,222,128,0.18)' }] : sel === 'cos' ? [{ from: WARM, to: TOTAL, label: '', color: 'rgba(74,222,128,0.10)' }] : []
  return (
    <div className="op-recipe">
      <div className="op-recipe__line" role="tablist" aria-label="The pieces of the recipe">
        {PARTS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === sel} className={cx('op-recipe__chip', p.id === sel && 'is-on')} onClick={() => setSel(p.id)}>
            {p.chip}
          </button>
        ))}
      </div>
      <div className="op-recipe__panel" role="tabpanel">
        <h4>{part.title}</h4>
        <p>{part.body}</p>
        <p className="op-recipe__act">
          {part.href ? (
            <a href={part.href}>Explained in {part.act}</a>
          ) : (
            <>{part.act}</>
          )}
        </p>
      </div>
      <p className="op-sub">The step size over a whole training run of the 6.7 billion parameter model, in units of 10⁻⁴.</p>
      <Chart
        series={[{ id: 'lr', label: 'step size', color: palette.accent, points: zoom ? zpts : pts }]}
        xDomain={[0, zoom ? 6000 : TOTAL]}
        yDomain={[0, 3.5]}
        xTicks={(zoom ? [0, 2000, 4000, 6000] : [0, 50000, 100000, 150000, 200000, 250000]).map((v) => ({ v, label: v === 0 ? '0' : v >= 10000 ? `${v / 1000}k` : v.toLocaleString('en-US') }))}
        yTicks={[0, 1, 2, 3].map((v) => ({ v }))}
        xLabel={zoom ? 'step (the first 6,000 of about 250,000)' : 'step (about 250,000 in all)'}
        bands={bands}
        height={200}
        padLeft={32}
        aria="The step size over a training run: a straight climb to 3 × 10⁻⁴ in the first 2,000 steps, then a slow fall along a cosine to 3 × 10⁻⁵ at step 250,000."
      />
    </div>
  )
}

/** The edge case: the slope is exactly zero for a long time, then becomes 1. */
export function WakeUp() {
  const [silent, setSilent] = useState(1000)
  const N = 120
  const data = useMemo(() => {
    const g = [...Array(silent).fill(0), ...Array(N).fill(1)]
    return adamSteps(g, true)
      .slice(silent)
      .map((r) => r.step)
  }, [silent])
  const always = useMemo(() => adamSteps(Array(N).fill(1), true).map((r) => r.step), [])
  const peak = Math.max(...data)
  return (
    <div className="op-wake">
      <ul className="op-legend">
        <li>
          <i className="op-key" style={{ background: palette.warn }} /> after {silent} steps of zero slope
        </li>
        <li>
          <i className="op-key" style={{ background: palette.accent }} /> a weight whose slope was always 1
        </li>
      </ul>
      <Chart
        series={[
          { id: 'wake', label: 'after the silence', color: palette.warn, points: data.map((s, i) => [i + 1, s] as [number, number]) },
          { id: 'always', label: 'slope was always 1', color: palette.accent, points: always.map((s, i) => [i + 1, s] as [number, number]) },
        ]}
        xDomain={[1, N]}
        yDomain={[0, 7]}
        xTicks={[1, 20, 40, 60, 80, 100, 120].map((v) => ({ v }))}
        yTicks={[0, 1, 2, 3, 4, 5, 6, 7].map((v) => ({ v }))}
        xLabel="steps since the slope became 1"
        height={230}
        padLeft={30}
        aria={`Adam's step after ${silent} silent steps, as a multiple of the step size. The first step is ${data[0].toFixed(1)} times the size of a normal step and the biggest is ${peak.toFixed(1)} times.`}
      />
      <Slider label="Steps of exactly zero slope first" value={silent} min={0} max={2000} step={50} onChange={setSilent} format={(x) => String(x)} />
      <dl className="op-stats">
        <div>
          <dt>First step</dt>
          <dd className={cx(data[0] > 1.5 && 'is-bad')}>{data[0].toFixed(2)}×</dd>
        </div>
        <div>
          <dt>Biggest step</dt>
          <dd className={cx(peak > 1.5 && 'is-bad')}>{peak.toFixed(2)}×</dd>
        </div>
      </dl>
      <p className="op-note">Step size in units of the step size you set. A weight that always saw a slope of 1 takes a step of exactly 1 every time.</p>
    </div>
  )
}
