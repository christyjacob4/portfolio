'use client'

// The post's map: the three steps of TurboQuant. `stage` lights one of them
// (1 rotate, 2 snap, 3 keep the signs); 0 lights none, 4 lights all.

import React from 'react'
import { cx } from '@/components/story/util'

const STAGES = [
  {
    n: 1,
    title: 'Rotate',
    what: 'Multiply the key by a fixed random rotation. Its length and dot products do not change, but its numbers now follow a known bell curve.',
    short: 'Rotate',
    act: 'Act 2',
  },
  {
    n: 2,
    title: 'Snap',
    what: 'Round each number to the nearest of a few fixed levels, chosen once for the bell curve. Store only which level: 2 bits.',
    short: 'Snap to levels',
    act: 'Acts 3 and 4',
  },
  {
    n: 3,
    title: 'Keep the signs',
    what: 'Take what snapping got wrong, multiply it by random directions, and keep only the sign of each result: 1 bit. This removes the lean.',
    short: 'Keep the signs of what is left',
    act: 'Acts 5 and 6',
  },
]

export function PipelineMap({ stage = 4, compact = false }: { stage?: number; compact?: boolean }) {
  const lit = (n: number) => stage === 4 || stage === n
  return (
    <div className={cx('tq-pipe', compact && 'is-compact')} role="group" aria-label="The three steps of TurboQuant">
      <div className="tq-pipe__end">
        <span className="tq-pipe__endtitle">A key</span>
        <span className="tq-pipe__endsub">128 numbers</span>
      </div>
      {STAGES.map((s) => (
        <React.Fragment key={s.n}>
          <span className="tq-pipe__arrow" aria-hidden="true">
            →
          </span>
          <div className={cx('tq-pipe__box', lit(s.n) && 'is-lit', stage !== 4 && stage !== 0 && !lit(s.n) && 'is-dim')}>
            <span className="tq-pipe__n">{s.n}</span>
            <span className="tq-pipe__title">{compact ? s.short : s.title}</span>
            {compact ? null : <span className="tq-pipe__what">{s.what}</span>}
            {compact ? null : <span className="tq-pipe__act">{s.act}</span>}
          </div>
        </React.Fragment>
      ))}
      <span className="tq-pipe__arrow" aria-hidden="true">
        →
      </span>
      <div className="tq-pipe__end is-stored">
        <span className="tq-pipe__endtitle">Stored</span>
        <span className="tq-pipe__endsub">3 bits a number</span>
      </div>
    </div>
  )
}
