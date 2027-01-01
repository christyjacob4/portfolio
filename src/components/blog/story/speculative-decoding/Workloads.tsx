'use client'

// Act 8: the speed-up the formula gives across a rough acceptance range for
// four kinds of text (illustrative acceptance ranges).

import React from 'react'
import { speedup, T_DRAFT, T_TARGET } from './example'

export const WORKLOADS = [
  { name: 'JSON output', a: [0.9, 0.95] },
  { name: 'Code completion', a: [0.85, 0.95] },
  { name: 'A short story', a: [0.4, 0.6] },
  { name: 'A maths proof', a: [0.3, 0.5] },
] as const

export function WorkloadBars() {
  const lo = 0.8
  const hi = 4.2
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  return (
    <div className="sd-work" role="group" aria-label="Reported speed-up by kind of text">
      <div className="sd-work__row sd-work__row--axis" aria-hidden="true">
        <span />
        <div className="sd-work__axis">
          {[1, 2, 3, 4].map((t) => (
            <span key={t} style={{ left: x(t) }}>{t}×</span>
          ))}
        </div>
        <span />
      </div>
      {WORKLOADS.map((w) => {
        const lo2 = speedup(w.a[0], 5, T_DRAFT, T_TARGET)
        const hi2 = speedup(w.a[1], 5, T_DRAFT, T_TARGET)
        return (
          <div key={w.name} className="sd-work__row">
            <p className="sd-work__name">
              {w.name}
              <small>acceptance {Math.round(w.a[0] * 100)} to {Math.round(w.a[1] * 100)}%</small>
            </p>
            <div className="sd-work__track" role="img" aria-label={`${w.name}: the formula gives ${lo2.toFixed(2)} to ${hi2.toFixed(2)} times across that acceptance range.`}>
              {[1, 2, 3, 4].map((t) => (
                <i key={t} style={{ left: x(t) }} />
              ))}
              <span className="sd-work__range" style={{ left: x(lo2), width: `calc(${x(hi2)} - ${x(lo2)})` }} />
            </div>
            <p className="sd-work__num">
              {lo2.toFixed(2)} to {hi2.toFixed(2)}×
            </p>
          </div>
        )
      })}
    </div>
  )
}
