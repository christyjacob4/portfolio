'use client'

// Act 4: weight decay written as "add lambda w to the gradient" passes through Adam's division.
// Two weights that start equal, whose slopes from the loss are pure noise of very different size.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { normals } from './example'
import { Chart } from './Chart'

const STEPS = 200
const LR = 0.01
const WD = 0.5
const SMALL = 0.01

function run(sigma: number, method: 'l2' | 'adamw', seed: number) {
  const z = normals(seed, STEPS)
  let w = 1, m = 0, v = 0
  const out: [number, number][] = [[0, 1]]
  for (let t = 1; t <= STEPS; t++) {
    const g = z[t - 1] * sigma + (method === 'l2' ? WD * w : 0)
    m = 0.9 * m + 0.1 * g
    v = 0.999 * v + 0.001 * g * g
    const mh = m / (1 - 0.9 ** t)
    const vh = v / (1 - 0.999 ** t)
    if (method === 'adamw') w -= LR * WD * w
    w -= (LR * mh) / (Math.sqrt(vh) + 1e-8)
    out.push([t, w])
  }
  return out
}

export function DecayLab() {
  const [big, setBig] = useState(10)
  const data = useMemo(
    () => ({
      l2: { big: run(big, 'l2', 11), small: run(SMALL, 'l2', 12) },
      adamw: { big: run(big, 'adamw', 11), small: run(SMALL, 'adamw', 12) },
    }),
    [big],
  )
  const panel = (id: 'l2' | 'adamw', title: string, sub: string) => {
    const d = data[id]
    const b = d.big[STEPS][1]
    const s = d.small[STEPS][1]
    return (
      <div className="op-decay__panel">
        <h4>{title}</h4>
        <p className="op-sub">{sub}</p>
        <Chart
          series={[
            { id: 'big', label: `big slopes (${big})`, color: palette.q, points: d.big },
            { id: 'small', label: `small slopes (${SMALL})`, color: palette.k, points: d.small },
          ]}
          xDomain={[0, STEPS]}
          yDomain={[-0.2, 1.5]}
          xTicks={[0, 50, 100, 150, 200].map((v) => ({ v }))}
          yTicks={[0, 0.5, 1, 1.5].map((v) => ({ v }))}
          xLabel="step"
          height={190}
          padLeft={34}
          aria={`${title}: after ${STEPS} steps the weight with big slopes is ${b.toFixed(2)} and the weight with small slopes is ${s.toFixed(2)}, both starting at 1.`}
        />
        <p className="op-decay__res">
          After {STEPS} steps: big-slope weight <b style={{ color: palette.q }}>{b.toFixed(2)}</b>, small-slope weight <b style={{ color: palette.k }}>{s.toFixed(2)}</b>
        </p>
      </div>
    )
  }
  return (
    <div className="op-decay">
      <ul className="op-legend">
        <li>
          <i className="op-key" style={{ background: palette.q }} /> weight with big slopes
        </li>
        <li>
          <i className="op-key" style={{ background: palette.k }} /> weight with small slopes ({SMALL})
        </li>
      </ul>
      <Slider label="Size of the big weight’s slopes" value={big} min={1} max={30} step={1} onChange={setBig} format={(x) => String(x)} />
      <div className="op-decay__panels">
        {panel('l2', 'Decay added to the slope', 'Adam, with weight decay the old way')}
        {panel('adamw', 'Decay applied to the weight', 'AdamW')}
      </div>
    </div>
  )
}
