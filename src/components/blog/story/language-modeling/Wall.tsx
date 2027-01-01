'use client'

// Act 7: the wall. One box for the whole sentence, steps that cannot overlap,
// and a checklist nothing so far passes.

import React, { useState } from 'react'
import { Slider } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'

const BOX = 512

/** A sentence of N words squeezed into one vector whose size does not change. */
export function Squeeze() {
  const [n, setN] = useState(12)
  const each = BOX / n
  return (
    <div className="lm-sq">
      <Slider label="Words in the sentence" value={n} min={4} max={40} onChange={setN} />
      <div className="lm-sq__flow">
        <div className="lm-sq__stage">
          <p className="lm-label">Encoder reads</p>
          <div className="lm-sq__words" role="img" aria-label={`${n} words`}>
            {Array.from({ length: n }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <p className="lm-sq__big">{n} words</p>
        </div>
        <span className="lm-sq__arrow" aria-hidden="true" />
        <div className="lm-sq__stage is-box">
          <p className="lm-label">The only thing passed on</p>
          <div className="lm-sq__vec" role="img" aria-label={`One vector of ${BOX} numbers, shared by ${n} words`}>
            {Array.from({ length: n }, (_, i) => (
              <span key={i} style={{ flexGrow: 1 }} />
            ))}
          </div>
          <p className="lm-sq__big">{BOX} numbers</p>
        </div>
        <span className="lm-sq__arrow" aria-hidden="true" />
        <div className="lm-sq__stage">
          <p className="lm-label">Decoder writes</p>
          <p className="lm-sq__dec">from that vector alone</p>
        </div>
      </div>
      <p className="lm-sq__each" aria-live="polite">
        Numbers available per word: <b>{each >= 10 ? Math.round(each) : each.toFixed(1)}</b>
      </p>
    </div>
  )
}

const WORDS = 12

/** The same twelve jobs on one to eight processors, with and without a chain of dependence. */
export function WaitingLine({ guessId = 'a7-rounds' }: { guessId?: string }) {
  const guessed = useResolved(guessId)
  const [p, setP] = useState(4)
  const chainTime = WORDS
  const freeTime = Math.ceil(WORDS / p)
  return (
    <div className="lm-wait">
      <Slider label="Processors" value={p} min={1} max={8} onChange={setP} />
      <Lane title="Each step needs the one before" hide={!guessed} done={chainTime} cells={Array.from({ length: WORDS }, (_, i) => ({ row: i % p, col: i, n: i + 1 }))} p={p} total={WORDS} chain />
      <Lane title="The steps do not depend on each other" done={freeTime} cells={Array.from({ length: WORDS }, (_, i) => ({ row: i % p, col: Math.floor(i / p), n: i + 1 }))} p={p} total={WORDS} />
    </div>
  )
}

function Lane({ title, done, cells, p, total, chain, hide }: { title: string; done: number; hide?: boolean; cells: { row: number; col: number; n: number }[]; p: number; total: number; chain?: boolean }) {
  return (
    <div className="lm-lane">
      <div className="lm-lane__head">
        <span className="lm-label">{title}</span>
        <span className={cx('lm-lane__done', chain && 'is-slow')}>{hide ? 'answer above to see the result' : `done after ${done} ${done === 1 ? 'round' : 'rounds'}`}</span>
      </div>
      <div className="lm-lane__grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${p}, 1fr)` }} role="img" aria-label={`${title}: all ${total} steps finish after ${done} rounds on ${p} processors`}>
        {Array.from({ length: p * total }, (_, k) => (
          <span key={k} className="lm-lane__idle" style={{ gridRow: Math.floor(k / total) + 1, gridColumn: (k % total) + 1 }} />
        ))}
        {(hide ? [] : cells).map((c) => (
          <span key={c.n} className={cx('lm-lane__cell', chain && 'is-chain')} style={{ gridRow: c.row + 1, gridColumn: c.col + 1 }}>
            {c.n}
          </span>
        ))}
      </div>
      <p className="lm-lane__axis">time, in rounds</p>
    </div>
  )
}

const MODELS: { name: string; blurb: string; direct: boolean | null; parallel: boolean | null; order: boolean | null }[] = [
  { name: 'Average the word vectors', blurb: 'Act 3', direct: false, parallel: true, order: false },
  { name: 'A recurrent network', blurb: 'Act 4', direct: false, parallel: false, order: true },
  { name: 'An LSTM', blurb: 'Act 6', direct: false, parallel: false, order: true },
  { name: 'What comes next', blurb: 'The next post', direct: null, parallel: null, order: null },
]

const CHECKS = [
  { key: 'direct', label: 'Any word can look straight at any other' },
  { key: 'parallel', label: 'All the words are handled at once' },
  { key: 'order', label: 'The order of the words still counts' },
] as const

/** The checklist every model so far fails in some row. */
export function WishList() {
  return (
    <div className="lm-wish">
      {MODELS.map((m) => (
        <div key={m.name} className={cx('lm-wish__card', m.direct === null && 'is-next')}>
          <p className="lm-wish__name">{m.name}</p>
          <p className="lm-wish__blurb">{m.blurb}</p>
          <ul>
            {CHECKS.map((c) => {
              const v = m[c.key]
              return (
                <li key={c.key}>
                  <span>{c.label}</span>
                  <b className={cx(v === true && 'is-yes', v === false && 'is-no', v === null && 'is-q')}>{v === null ? '?' : v ? 'yes' : 'no'}</b>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
