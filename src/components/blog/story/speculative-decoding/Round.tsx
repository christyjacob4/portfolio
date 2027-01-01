'use client'

// Act 2: one round of draft-then-check on the running sentence.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import {
  CONTEXT,
  CORRECTION,
  FIRST_REJECT,
  K,
  PLAIN_MS,
  ROUND,
  ROUND_MS,
  ROUND_OUT,
  T_DRAFT,
  T_TARGET,
  accept,
  fmt,
} from './example'

/** The five drafted tokens with the draft model's confidence. Inside a <Pick>, click one. */
export function DraftGuess() {
  const pick = usePick()
  return (
    <div className="sd-guess">
      <p className="sd-ctx">
        {CONTEXT.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </p>
      <p className="sd-guess__t">The small model drafts five tokens, and says how sure it was of each.</p>
      <div className="sd-guess__row" role="group" aria-label="Drafted tokens">
        {ROUND.map((t, i) => {
          const v = String(i)
          const selected = pick?.selected.includes(v)
          const wrong = pick?.wrong.includes(v)
          const isAnswer = pick?.resolved && pick.answer.includes(v)
          const cls = cx('sd-guess__tok', selected && 'is-selected', wrong && 'is-wrong', isAnswer && 'is-answer')
          const inner = (
            <>
              <span className="sd-guess__w">{t.tok}</span>
              <span className="sd-guess__q">{Math.round(t.q * 100)}% sure</span>
            </>
          )
          return pick && !pick.resolved ? (
            <button key={i} type="button" className={cls} aria-pressed={selected} aria-label={`${t.tok}, draft model ${Math.round(t.q * 100)} percent sure`} disabled={wrong} onClick={() => pick.pick(v)}>
              {inner}
            </button>
          ) : (
            <span key={i} className={cls}>
              {inner}
            </span>
          )
        })}
      </div>
    </div>
  )
}

const TITLES = [
  'The small model writes five tokens',
  'The large model scores all five at once',
  'Check from the left: three are kept',
  'The fourth is rejected, the rest is dropped',
  'One token from the large model fills the gap',
]

function verdict(i: number, step: number): { text: string; tone: 'keep' | 'reject' | 'drop' | 'none' } {
  const t = ROUND[i]
  const r = accept(t.p, t.q)
  if (step < 2) return { text: '', tone: 'none' }
  if (i < FIRST_REJECT) {
    return {
      text: r >= 1 ? 'p ≥ q: keep' : `p/q ${fmt(r)}, draw ${fmt(t.u)}: keep`,
      tone: 'keep',
    }
  }
  if (step < 3) return { text: '', tone: 'none' }
  if (i === FIRST_REJECT) return { text: `p/q ${fmt(r)}, draw ${fmt(t.u)}: reject`, tone: 'reject' }
  return { text: 'dropped', tone: 'drop' }
}

export function RoundTrace() {
  const { step } = useStep(0)
  const s = Math.min(step, TITLES.length - 1)
  const ms = s === 0 ? K * T_DRAFT : ROUND_MS
  const out = s >= 4 ? ROUND_OUT : s >= 3 ? ROUND_OUT.slice(0, FIRST_REJECT) : s >= 2 ? ROUND_OUT.slice(0, FIRST_REJECT) : []
  return (
    <div className="sd-round" data-step={s}>
      <p className="sd-round__title">
        <span className="sd-round__n">{s + 1}</span> {TITLES[s]}
      </p>
      <p className="sd-ctx">
        {CONTEXT.map((w) => (
          <span key={w}>{w}</span>
        ))}
        {out.map((w, i) => (
          <span key={w + i} className={cx('is-out', s >= 4 && i === out.length - 1 && 'is-fix')}>
            {w}
          </span>
        ))}
      </p>
      <div className="sd-round__table" role="table" aria-label={TITLES[s]}>
        <div className="sd-round__row sd-round__row--head" role="row">
          <span role="columnheader">token</span>
          <span role="columnheader" className="is-draft">q</span>
          <span role="columnheader" className="is-target">p</span>
          <span role="columnheader">check</span>
        </div>
        {ROUND.map((t, i) => {
          const v = verdict(i, s)
          const replaced = s >= 4 && i === FIRST_REJECT
          return (
            <div key={i} className={cx('sd-round__row', replaced ? 'is-fixrow' : v.tone !== 'none' && `is-${v.tone}`)} role="row">
              <span role="cell" className="sd-round__tok">
                {replaced ? <b>{CORRECTION}</b> : t.tok}
              </span>
              <span role="cell" className="is-draft">{replaced ? '' : fmt(t.q)}</span>
              <span role="cell" className="is-target">{replaced ? '' : s >= 1 ? fmt(t.p) : '…'}</span>
              <span role="cell" className="sd-round__v">
                {replaced ? `replaces ${t.tok}: drawn from the large model` : v.text}
              </span>
            </div>
          )
        })}
      </div>
      <div className="sd-round__foot">
        <span>
          Time so far <strong>{ms} ms</strong>
          {s === 0 ? ` (${K} × ${T_DRAFT})` : s === 1 ? ` (${K * T_DRAFT} + ${T_TARGET})` : ''}
        </span>
        {s >= 4 ? (
          <span>
            {ROUND_OUT.length} tokens. Alone: <strong>{PLAIN_MS} ms</strong>
          </span>
        ) : null}
      </div>
    </div>
  )
}
