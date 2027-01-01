'use client'

// Act 4: one step of a recurrent network by hand, and the loop unrolled over
// the running sentence with the fading influence of every word.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { embed, fmt, influence, KEYS_I, pct, RUN, SENTENCE, WERE_I, WH } from './example'

// ---------------------------------------------------------------------------
// One step by hand: reading "keys" with the notes left by "The".
// ---------------------------------------------------------------------------

export function RnnByHand({ blankId = 'a4-hand' }: { blankId?: string }) {
  const resolved = useResolved(blankId)
  const h = RUN.hs[0]
  const x = embed('keys')
  const pre = RUN.pres[1]
  const hNew = RUN.hs[1]
  return (
    <div className="lm-hand">
      <div className="lm-hand__inputs">
        <div className="lm-hand__in is-notes">
          <span className="lm-label">Old notes (after <em>The</em>)</span>
          <Nums values={h} />
        </div>
        <div className="lm-hand__in is-word">
          <span className="lm-label">New word <em>keys</em></span>
          <Nums values={x} />
        </div>
      </div>
      <p className="lm-note">
        The same weights every time: the first number of the new notes uses {fmt(WH[0][0], 1)} and {fmt(WH[0][1], 1)} on the old notes, the second uses {fmt(WH[1][0], 1)} and{' '}
        {fmt(WH[1][1], 1)}.
      </p>
      {[0, 1].map((r) => {
        const blank = r === 0 && !resolved
        return (
          <div key={r} className="lm-hand__line">
            <span className="lm-label">{r === 0 ? 'First number of the new notes' : 'Second number'}</span>
            <div className="lm-hand__sum">
              <Term w={WH[r][0]} v={h[0]} tone="notes" />
              <span className="lm-op">+</span>
              <Term w={WH[r][1]} v={h[1]} tone="notes" />
              <span className="lm-op">+</span>
              <span className="lm-term is-word">
                <b>{fmt(x[r])}</b>
              </span>
              <span className="lm-op">=</span>
              <span className={cx('lm-term is-result', blank && 'is-blank')}>
                <b>{blank ? '?' : fmt(pre[r])}</b>
              </span>
              <span className="lm-op">
                tanh <span aria-hidden="true">→</span>
              </span>
              <span className={cx('lm-term is-new', blank && 'is-blank')}>
                <b>{blank ? '?' : fmt(hNew[r])}</b>
              </span>
            </div>
          </div>
        )
      })}
      <div className="lm-hand__out">
        <span className="lm-label">New notes (after <em>keys</em>)</span>
        {resolved ? <Nums values={hNew} /> : <Nums values={[NaN, hNew[1]]} />}
      </div>
    </div>
  )
}

function Term({ w, v, tone }: { w: number; v: number; tone: 'notes' }) {
  return (
    <span className={cx('lm-term', `is-${tone}`)}>
      <i>{fmt(w, 1)}</i> × <b>{fmt(v)}</b>
    </span>
  )
}

/** The diverging scale, held to half strength so the numbers on it stay easy to read. */
function notesFill(x: number) {
  const c = Math.max(-1, Math.min(1, x))
  return withAlpha(c < 0 ? palette.k : palette.q, 0.08 + Math.abs(c) * 0.42)
}

function Nums({ values }: { values: number[] }) {
  return (
    <span className="lm-nums">
      {values.map((v, i) => (
        <span key={i} style={Number.isNaN(v) ? undefined : { background: notesFill(v) }}>
          {Number.isNaN(v) ? '?' : fmt(v)}
        </span>
      ))}
    </span>
  )
}

// ---------------------------------------------------------------------------
// The loop, then unrolled. How much of each word is still in the box?
// ---------------------------------------------------------------------------

/** At each scroll step: how far the network has read, and what is shown. */
const STEPS: { t: number; view: 'loop' | 'rows' | 'factors' }[] = [
  { t: 0, view: 'loop' },
  { t: 1, view: 'rows' },
  { t: 4, view: 'rows' },
  { t: WERE_I, view: 'rows' },
  { t: WERE_I, view: 'factors' },
]

export function UnrolledNotes() {
  const { step } = useStep(0)
  const s = STEPS[Math.min(step, STEPS.length - 1)]
  if (s.view === 'loop') return <Loop />
  const t = s.t
  return (
    <div className="lm-unroll" data-view={s.view}>
      <p className="lm-unroll__head">
        <span>Word</span>
        <span>Box after it</span>
        <span>How much of this word still moves the box</span>
      </p>
      <ol className="lm-unroll__rows" aria-label={`The network has read up to the word ${SENTENCE[t]}.`}>
        {SENTENCE.map((w, j) => {
          const read = j <= t
          const r = read ? influence(t, j) : 0
          const isKeys = j === KEYS_I
          const factor = read && j < t ? influence(t, j + 1) === 0 ? 0 : r / influence(t, j + 1) : null
          return (
            <li key={j} className={cx('lm-unroll__row', read && 'is-read', j === t && 'is-now', isKeys && 'is-keys')}>
              {s.view === 'factors' && factor !== null ? (
                <span className="lm-unroll__factor" aria-hidden="true">
                  × {fmt(factor)}
                </span>
              ) : null}
              <span className="lm-unroll__word">{w}</span>
              <span className="lm-unroll__box">
                {read ? <Nums values={RUN.hs[j]} /> : <span className="lm-unroll__wait">not read yet</span>}
              </span>
              <span className="lm-unroll__bar">
                {read ? (
                  <>
                    <span className="lm-unroll__fill" style={{ width: `${Math.max(r * 100, 0.6)}%` }} />
                    <span className="lm-unroll__pct">{pct(r)}</span>
                  </>
                ) : null}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Loop() {
  return (
    <div className="lm-loop">
      <p className="lm-label">One box, one set of weights</p>
      <div className="lm-loop__flow" role="img" aria-label="The new word and the old box go into one step. Out comes the new box, which is fed back in as the old box before the next word.">
        <div className="lm-loop__in">
          <div className="lm-loop__item is-word">
            <small>next word</small>
            <b>keys</b>
          </div>
          <div className="lm-loop__item is-box">
            <small>box before</small>
            <Nums values={RUN.hs[0]} />
          </div>
        </div>
        <div className="lm-loop__step">
          <span className="lm-loop__arrow" aria-hidden="true" />
          <div className="lm-loop__rule">
            <small>one step</small>
            <b>same weights every time</b>
          </div>
          <span className="lm-loop__arrow" aria-hidden="true" />
        </div>
        <div className="lm-loop__item is-box is-out">
          <small>box after</small>
          <Nums values={RUN.hs[1]} />
        </div>
      </div>
      <div className="lm-loop__return" aria-hidden="true" />
      <p className="lm-loop__back">The box after becomes the box before for the next word.</p>
    </div>
  )
}
