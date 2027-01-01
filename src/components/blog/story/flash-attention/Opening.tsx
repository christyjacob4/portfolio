'use client'

// The opening figure: the same attention computed two ways, measured on a real
// GPU by Dao et al. (2022, Figure 2, left). Arithmetic goes up, traffic and
// time go down.

import React from 'react'
import { palette } from '@/components/story/palette'
import { fmt, PROFILE } from './example'

type Row = {
  id: string
  title: string
  unit: string
  standard: number
  flash: number
  digits: number
  verdict: string
  good: boolean
}

const ratio = (a: number, b: number) => fmt(a / b, 1)

const ROWS: Row[] = [
  {
    id: 'flops',
    title: 'Arithmetic done',
    unit: 'billion operations',
    standard: PROFILE.gflops.standard,
    flash: PROFILE.gflops.flash,
    digits: 1,
    verdict: `${Math.round((PROFILE.gflops.flash / PROFILE.gflops.standard - 1) * 100)}% more`,
    good: false,
  },
  {
    id: 'traffic',
    title: 'Data moved to and from far memory',
    unit: 'gigabytes',
    standard: PROFILE.hbmGB.standard,
    flash: PROFILE.hbmGB.flash,
    digits: 1,
    verdict: `${ratio(PROFILE.hbmGB.standard, PROFILE.hbmGB.flash)} times less`,
    good: true,
  },
  {
    id: 'time',
    title: 'Time taken',
    unit: 'milliseconds',
    standard: PROFILE.ms.standard,
    flash: PROFILE.ms.flash,
    digits: 1,
    verdict: `${ratio(PROFILE.ms.standard, PROFILE.ms.flash)} times less`,
    good: true,
  },
]

/** Two ways to compute the same attention, side by side on three measures. */
export function ProfileCompare() {
  return (
    <div className="fa-prof" role="group" aria-label="Standard attention against Flash Attention: arithmetic, data moved, time">
      {ROWS.map((r) => {
        const max = Math.max(r.standard, r.flash)
        return (
          <div className="fa-prof__row" key={r.id}>
            <p className="fa-prof__title">
              {r.title}
              <span className={r.good ? 'fa-prof__verdict is-good' : 'fa-prof__verdict'}>{r.verdict}</span>
            </p>
            {(
              [
                ['Standard', r.standard, palette.muted],
                ['Flash', r.flash, palette.accent],
              ] as const
            ).map(([name, v, color]) => (
              <div className="fa-prof__bar" key={name}>
                <span className="fa-prof__name">{name}</span>
                <span className="fa-prof__track" aria-hidden="true">
                  <span className="fa-prof__fill" style={{ width: `${(v / max) * 100}%`, background: color }} />
                </span>
                <span className="fa-prof__n">
                  {fmt(v, r.digits)}
                  <i>{r.id === 'time' ? ' ms' : r.id === 'traffic' ? ' GB' : ''}</i>
                </span>
              </div>
            ))}
          </div>
        )
      })}
      <p className="fa-prof__foot">
        The second method does more arithmetic and still finishes first.
      </p>
    </div>
  )
}
