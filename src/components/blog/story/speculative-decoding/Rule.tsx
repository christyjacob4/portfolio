'use client'

// Act 3: the acceptance rule on the three-token position.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { accept, DRAFTS, overlap, P3, Q3, topOnly, VOCAB } from './example'
import { Bar, DistCompare, Key } from './Parts'

/**
 * Large model p and draft q for three tokens, the chance each is accepted when
 * proposed, and (at the bottom) the overall chance. Inside a <Pick> the rows
 * are buttons. With `adjustable` the reader can swap in other drafts.
 */
export function RuleBars({ adjustable = false, showAccept = true }: { adjustable?: boolean; showAccept?: boolean }) {
  const pick = usePick()
  const [d, setD] = useState('example')
  const q = adjustable ? DRAFTS.find((x) => x.id === d)!.q : Q3
  const total = overlap(P3, q)
  return (
    <div className="sd-rule">
      {adjustable ? (
        <Segmented
          label="Draft model"
          value={d}
          onChange={setD}
          options={DRAFTS.map((x) => ({ value: x.id, label: x.short }))}
        />
      ) : null}
      <Key items={[{ tone: 'target', label: 'large model p' }, { tone: 'draft', label: 'draft model q' }]} />
      <div className="sd-rule__rows" role="group" aria-label="Probabilities for three tokens">
        {VOCAB.map((tok, i) => {
          const v = String(i)
          const selected = pick?.selected.includes(v)
          const wrong = pick?.wrong.includes(v)
          const isAnswer = pick?.resolved && pick.answer.includes(v)
          const a = accept(P3[i], q[i])
          const cls = cx('sd-rule__row', selected && 'is-selected', wrong && 'is-wrong', isAnswer && 'is-answer')
          const inner = (
            <>
              <span className="sd-rule__tok">{tok}</span>
              <span className="sd-rule__bars">
                <Bar value={P3[i]} tone="target" text={P3[i].toFixed(2)} />
                <Bar value={q[i]} tone="draft" text={q[i].toFixed(2)} />
              </span>
              {showAccept ? (
                <span className="sd-rule__acc">
                  <small>accepted when proposed</small>
                  <strong className={cx(a < 1 && 'is-less')}>{a >= 0.9995 ? 'always' : `${Math.round(a * 100)}%`}</strong>
                </span>
              ) : null}
            </>
          )
          return pick && !pick.resolved ? (
            <button key={tok} type="button" className={cls} aria-pressed={selected} aria-label={`${tok}: large model ${P3[i]}, draft model ${q[i]}`} disabled={wrong} onClick={() => pick.pick(v)}>
              {inner}
            </button>
          ) : (
            <div key={tok} className={cls}>
              {inner}
            </div>
          )
        })}
      </div>
      {showAccept ? (
        <div className="sd-rule__sum">
          <span className="sd-rule__sumt">Any proposed token is accepted</span>
          <span className="sd-rule__stack" role="img" aria-label={`${Math.round(total * 100)} percent of proposals are accepted`}>
            <span className="is-yes" style={{ width: `${total * 100}%` }} />
            <span className="is-no" style={{ width: `${(1 - total) * 100}%` }} />
          </span>
          <span className="sd-rule__sumn">
            <strong>{Math.round(total * 100)}%</strong> of the time (the part where the two charts overlap)
          </span>
        </div>
      ) : null}
    </div>
  )
}

/** What "keep the draft token only if it is the large model's top choice" would write. */
export function GreedyFlaw() {
  const out = topOnly(P3)
  return (
    <DistCompare
      label="What the large model says against what the top-token rule writes"
      aLabel="what the large model would say"
      bLabel="what the top-token rule writes"
      aTone="target"
      bTone="warn"
      rows={VOCAB.map((t, i) => ({ token: t, a: P3[i], b: out[i] }))}
    />
  )
}
