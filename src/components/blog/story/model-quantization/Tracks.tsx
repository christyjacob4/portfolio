'use client'

// The picture this post keeps coming back to: one short track per weight, the
// grid's levels as ticks, the true weight as a ring, the stored level as a dot,
// and a red line for the miss between them.

import React from 'react'
import { cx } from '@/components/story/util'
import { sgn } from './example'

export type TrackRow = {
  /** The weight as written, e.g. "0.42". */
  value: number
  /** What it reads back as after storing. */
  back: number
  /** Where this row's grid has its levels. */
  levels: number[]
  /** Stored whole number, shown on the right. */
  stored?: string
  /** A small label above the row (the start of a group). */
  heading?: string
  /** Mark the row (for example the outlier). */
  flag?: 'outlier' | 'busy'
}

const num = (x: number, d = 2) => sgn(Math.abs(x) < 0.5 * 10 ** -d ? '0' : x.toFixed(d))

export function Tracks({
  rows,
  range,
  axis,
  label,
  digits = 2,
  tickNote,
  storedHead = 'stored → back',
}: {
  rows: TrackRow[]
  range: [number, number]
  axis: number[]
  label: string
  digits?: number
  /** Shown instead of ticks when a grid has too many levels to draw. */
  tickNote?: string
  storedHead?: string
}) {
  const [lo, hi] = range
  const at = (x: number) => `${((Math.min(hi, Math.max(lo, x)) - lo) / (hi - lo)) * 100}%`
  return (
    <div className="mq-tracks" role="img" aria-label={label}>
      <div className="mq-tracks__head" aria-hidden="true">
        <span>weight</span>
        <span />
        <span>{storedHead}</span>
      </div>
      {rows.map((r, i) => {
        const miss = Math.abs(r.back - r.value)
        const a = Math.min(r.value, r.back)
        const b = Math.max(r.value, r.back)
        const lv = r.levels
        const step = lv.length > 1 ? lv[1] - lv[0] : 0
        // A weight beyond the outermost level by more than half a step is squashed onto the edge.
        const clipped = lv.length > 1 && (r.value > lv[lv.length - 1] + step / 2 + 1e-9 || r.value < lv[0] - step / 2 - 1e-9)
        return (
          <React.Fragment key={i}>
            {r.heading ? <p className="mq-tracks__group">{r.heading}</p> : null}
            <div className={cx('mq-track', r.flag && `is-${r.flag}`)}>
              <span className="mq-track__w">{num(r.value, digits)}</span>
              <span className="mq-track__lane">
                {!tickNote
                  ? r.levels.map((l, k) =>
                      l >= lo && l <= hi ? (
                        <i
                          key={k}
                          className={cx('mq-tick', Math.abs(l - r.back) < 1e-9 && 'is-hit')}
                          style={{ left: at(l) }}
                        />
                      ) : null,
                    )
                  : null}
                <i className="mq-zero" style={{ left: at(0) }} />
                {miss > 0 ? (
                  <i
                    className="mq-miss"
                    style={{ left: at(a), width: `${((Math.min(hi, b) - Math.max(lo, a)) / (hi - lo)) * 100}%` }}
                  />
                ) : null}
                <i className={cx('mq-ring', clipped && 'is-off')} style={{ left: at(r.value) }} />
                <i className="mq-dot" style={{ left: at(r.back) }} />
              </span>
              <span className="mq-track__q">
                {r.stored !== undefined ? <b>{sgn(r.stored)}</b> : null}
                <em>{num(r.back, digits)}</em>
              </span>
            </div>
          </React.Fragment>
        )
      })}
      <div className="mq-axis" aria-hidden="true">
        <span />
        <span className="mq-axis__lane">
          {axis.map((t) => (
            <span key={t} style={{ left: at(t) }}>
              {sgn(String(t))}
            </span>
          ))}
        </span>
        <span />
      </div>
      {tickNote ? <p className="mq-tracks__note">{tickNote}</p> : null}
      <p className="mq-key" aria-hidden="true">
        <span>
          <i className="mq-ring mq-ring--key" /> the weight
        </span>
        <span>
          <i className="mq-dot mq-dot--key" /> what is stored
        </span>
        <span>
          <i className="mq-miss mq-miss--key" /> the miss
        </span>
        <span>
          <i className="mq-tick mq-tick--key" /> a level
        </span>
      </p>
    </div>
  )
}

/** A row of label and value pairs under a figure. */
export function Readout({ items }: { items: { k: string; v: React.ReactNode; tone?: 'warn' | 'accent' }[] }) {
  return (
    <dl className="mq-read">
      {items.map((it) => (
        <div key={it.k} className={cx(it.tone && `is-${it.tone}`)}>
          <dt>{it.k}</dt>
          <dd>{it.v}</dd>
        </div>
      ))}
    </dl>
  )
}
