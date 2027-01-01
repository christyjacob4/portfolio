'use client'

// Act 3: averaging loses order, and a fixed input cannot take any length.

import React, { useState } from 'react'
import { Slider } from '@/components/story/figure'
import { SortableList } from '@/components/story/questions/Arrange'
import { cx } from '@/components/story/util'
import { fmt, SENTENCE } from './example'

const VEC: Record<string, number[]> = {
  dog: [0.9, 0.2, -0.3],
  bites: [-0.4, 0.8, 0.5],
  man: [0.7, -0.1, 0.6],
}
const START = ['dog', 'bites', 'man']

const average = (words: string[]) => [0, 1, 2].map((d) => words.reduce((s, w) => s + VEC[w][d], 0) / words.length)

/** Drag the three words; their average never moves. */
export function AverageOrder() {
  const [order, setOrder] = useState<string[]>(START)
  const avg = average(order)
  const base = average(START)
  const same = avg.every((x, i) => Math.abs(x - base[i]) < 1e-9)
  const isStart = order.every((w, i) => w === START[i])
  return (
    <div className="lm-avg">
      <SortableList
        items={START.map((w) => ({ id: w, label: w }))}
        order={order}
        onChange={setOrder}
        direction="horizontal"
        label="The three words, in the order they are read"
        className="lm-avg__list"
        renderItem={(item) => (
          <span className="lm-avg__nums" aria-label={`Numbers for ${item.id}: ${VEC[item.id].join(', ')}`}>
            {VEC[item.id].map((x, i) => (
              <span key={i}>{fmt(x, 1)}</span>
            ))}
          </span>
        )}
      />
      <p className="lm-avg__read" aria-live="polite">
        Read as: <b>{order.join(' ')}</b>
      </p>
      <div className="lm-avg__sum">
        <span className="lm-label">Average of the three</span>
        <span className="lm-avg__nums is-avg" role="img" aria-label={`Average: ${avg.map((x) => fmt(x)).join(', ')}`}>
          {avg.map((x, i) => (
            <span key={i}>{fmt(x)}</span>
          ))}
        </span>
        <span className={cx('lm-tag', same ? 'is-same' : 'is-diff')}>
          {isStart ? 'the starting order' : same ? 'exactly the same' : 'changed'}
        </span>
      </div>
    </div>
  )
}

const SLOTS = 5

/** A network with five input slots, fed a sentence of any length. */
export function SlotsFit() {
  const [n, setN] = useState(3)
  const words = SENTENCE.slice(0, n)
  const fits = words.slice(0, SLOTS)
  const over = words.slice(SLOTS)
  const empty = Math.max(0, SLOTS - n)
  return (
    <div className="lm-slots">
      <Slider label="Words in the sentence" value={n} min={1} max={SENTENCE.length} onChange={setN} />
      <p className="lm-label">A network with {SLOTS} input slots</p>
      <div className="lm-slots__row" role="img" aria-label={`${fits.length} words in the slots, ${empty} slots empty, ${over.length} words left over`}>
        {Array.from({ length: SLOTS }, (_, i) => (
          <span key={i} className={cx('lm-slot', fits[i] ? 'is-full' : 'is-empty')}>
            {fits[i] ?? 'empty'}
          </span>
        ))}
      </div>
      <div className="lm-slots__over">
        {over.length ? (
          <>
            <span className="lm-label">No slot for these</span>
            <span className="lm-slots__chips">
              {over.map((w, i) => (
                <span key={i} className="lm-chip is-unknown">
                  {w}
                </span>
              ))}
            </span>
          </>
        ) : null}
      </div>
      <p className={cx('lm-slots__verdict', over.length || empty ? 'is-bad' : 'is-ok')} aria-live="polite">
        {over.length
          ? `${over.length} ${over.length === 1 ? 'word never reaches' : 'words never reach'} the network.`
          : empty
            ? `${empty} ${empty === 1 ? 'slot is' : 'slots are'} empty. Something has to fill them.`
            : 'A perfect fit, for this length only.'}
      </p>
    </div>
  )
}
