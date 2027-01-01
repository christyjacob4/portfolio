'use client'

// Act 4: the same sentence under four heads (illustrative weights), and the
// callback grid where one row does not sum to 1.

import React, { useState } from 'react'
import { palette, weightFill } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { SHORT, fmt, cellInk } from './example'
import { WeightGrid } from './Hand'

export const HEADS: { name: string; note: string; rows: number[][] }[] = [
  {
    name: 'What it describes',
    note: 'tired looks back at animal',
    rows: [
      [0.6, 0.2, 0.1, 0.05, 0.05],
      [0.2, 0.5, 0.1, 0.05, 0.15],
      [0.1, 0.5, 0.2, 0.1, 0.1],
      [0.05, 0.1, 0.1, 0.15, 0.6],
      [0.05, 0.7, 0.1, 0.05, 0.1],
    ],
  },
  {
    name: 'The next word',
    note: 'each word looks one ahead',
    rows: [
      [0.1, 0.8, 0.05, 0.03, 0.02],
      [0.03, 0.1, 0.8, 0.05, 0.02],
      [0.02, 0.03, 0.1, 0.8, 0.05],
      [0.02, 0.03, 0.05, 0.1, 0.8],
      [0.05, 0.05, 0.1, 0.1, 0.7],
    ],
  },
  {
    name: 'Subject and verb',
    note: 'was and animal find each other',
    rows: [
      [0.5, 0.3, 0.1, 0.05, 0.05],
      [0.1, 0.2, 0.6, 0.05, 0.05],
      [0.05, 0.7, 0.15, 0.05, 0.05],
      [0.1, 0.2, 0.4, 0.2, 0.1],
      [0.05, 0.3, 0.4, 0.1, 0.15],
    ],
  },
  {
    name: 'Itself',
    note: 'each word mostly keeps its own meaning',
    rows: [
      [0.8, 0.05, 0.05, 0.05, 0.05],
      [0.05, 0.75, 0.1, 0.05, 0.05],
      [0.05, 0.1, 0.7, 0.1, 0.05],
      [0.05, 0.05, 0.1, 0.75, 0.05],
      [0.05, 0.1, 0.05, 0.05, 0.75],
    ],
  },
]

/** Four heads as small grids. Click one to see it large with its numbers. */
export function HeadsGrid() {
  const [open, setOpen] = useState(0)
  const h = HEADS[open]
  return (
    <div className="tf-heads">
      <div className="tf-heads__thumbs" role="tablist" aria-label="Heads">
        {HEADS.map((head, i) => (
          <button
            key={head.name}
            type="button"
            role="tab"
            aria-selected={i === open}
            className={cx('tf-heads__thumb', i === open && 'is-on')}
            onClick={() => setOpen(i)}
          >
            <span className="tf-heads__mini" aria-hidden="true">
              {head.rows.map((row, r) =>
                row.map((w, c) => (
                  <span key={`${r}-${c}`} style={{ background: weightFill(w) }} />
                )),
              )}
            </span>
            <span className="tf-heads__name">
              <span className="tf-heads__n">Head {i + 1}</span>
              {head.name}
            </span>
          </button>
        ))}
      </div>
      <div className="tf-heads__big" role="tabpanel" aria-label={`Head ${open + 1}: ${h.name}`}>
        <p className="tf-heads__bigtitle">
          Head {open + 1}: <strong>{h.name}</strong> <span>({h.note})</span>
        </p>
        <WeightGrid
          rowLabels={SHORT}
          colLabels={SHORT}
          rows={h.rows}
          showNumbers
          rowTitle="word looking"
          colTitle="looks at"
        />
      </div>
    </div>
  )
}

/** Callback: one row of this grid does not add up to 1. Click it (inside a <Pick>). */
export const ROW_SUM_ROWS = [
  [0.5, 0.3, 0.1, 0.05, 0.05],
  [0.1, 0.2, 0.6, 0.05, 0.05],
  [0.05, 0.7, 0.15, 0.05, 0.05],
  [0.1, 0.3, 0.5, 0.2, 0.1],
  [0.05, 0.3, 0.4, 0.1, 0.15],
]
export const BAD_ROW = 3

export function RowSumHunt() {
  const pick = usePick()
  return (
    <div className="tf-rowhunt">
      <p className="tf-wgrid__coltitle">looks at →</p>
      <div className="tf-rowhunt__table" role="group" aria-label="Rows of the grid">
        <div className="tf-rowhunt__head" aria-hidden="true">
          <span />
          {SHORT.map((w) => (
            <span key={w}>{w}</span>
          ))}
          <span className="tf-rowhunt__sumh">{pick?.resolved ? 'sum' : ''}</span>
        </div>
        {ROW_SUM_ROWS.map((row, r) => {
          const value = String(r)
          const sum = row.reduce((a, b) => a + b, 0)
          const selected = pick?.selected.includes(value)
          const wrong = pick?.wrong.includes(value)
          const isAnswer = pick?.resolved && pick.answer.includes(value)
          const content = (
            <>
              <span className="tf-rowhunt__label">{SHORT[r]}</span>
              {row.map((w, c) => (
                <span
                  key={c}
                  className="tf-rowhunt__cell"
                  style={{ background: weightFill(w), color: cellInk(w) }}
                >
                  {fmt(w)}
                </span>
              ))}
              <span
                className="tf-rowhunt__sum"
                style={{ color: isAnswer ? palette.warn : palette.muted }}
              >
                {pick?.resolved ? fmt(sum) : ''}
              </span>
            </>
          )
          return pick && !pick.resolved ? (
            <button
              key={r}
              type="button"
              className={cx('tf-rowhunt__row', selected && 'is-selected', wrong && 'is-wrong')}
              onClick={() => pick.pick(value)}
              disabled={wrong}
              aria-label={`Row for ${SHORT[r]}: ${row.map((w) => fmt(w)).join(', ')}`}
            >
              {content}
            </button>
          ) : (
            <div key={r} className={cx('tf-rowhunt__row', isAnswer && 'is-answer')}>
              {content}
            </div>
          )
        })}
      </div>
    </div>
  )
}
