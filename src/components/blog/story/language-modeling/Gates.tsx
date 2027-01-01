'use client'

// Act 6: a gated memory cell reading the running sentence, with every gate
// value written down and the cell arithmetic computed live.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { CELL, fmt, GATES, influence, KEYS_I, pct, SENTENCE, type Slot } from './example'

/** The word read at each scroll step. */
const STEP_WORD = [0, 1, 2, 4, 8, 9]

const SLOT_INFO = {
  A: { name: 'Slot A', what: 'Is the subject plural?', lo: 'singular', hi: 'plural', min: -1 },
  B: { name: 'Slot B', what: 'Inside a side clause?', lo: 'no', hi: 'yes', min: 0 },
} as const

export function GatedMemory({ hideId = 'a6-forget' }: { hideId?: string }) {
  const { step } = useStep(0)
  const t = STEP_WORD[Math.min(step, STEP_WORD.length - 1)]
  const resolved = useResolved(hideId)
  const row = GATES[t]
  const prev = t === 0 ? { A: 0, B: 0 } : CELL[t - 1]
  const now = CELL[t]
  // the reader predicts the forget gate at "man" before it is shown
  const hidden = t === 4 && !resolved
  const keep = GATES.slice(KEYS_I + 1, t + 1).reduce((p, r) => p * r.A.f, 1)
  return (
    <div className="lm-gm">
      <p className="lm-gm__sentence" aria-label={`The cell has read up to the word ${SENTENCE[t]}.`}>
        {SENTENCE.map((w, j) => (
          <span key={j} className={cx('lm-gm__w', j === t && 'is-now', j < t && 'is-read', j > t && 'is-wait')}>
            {w}
          </span>
        ))}
      </p>
      <p className="lm-gm__note">{row.note}</p>
      <SlotCard id="A" old={prev.A} slot={row.A} now={now.A} h={now.hA} hideF={hidden} />
      <SlotCard id="B" old={prev.B} slot={row.B} now={now.B} h={now.hB} />
      {t >= 2 ? (
        <div className="lm-gm__cmp">
          <div className="lm-gm__cmprow">
            <span>Plain box</span>
            <span className="lm-gm__cmpbar"><span style={{ width: `${Math.max(influence(t, KEYS_I) * 100, 0.6)}%`, background: 'var(--sb-warn)' }} /></span>
            <b>{pct(influence(t, KEYS_I))}</b>
          </div>
          <div className="lm-gm__cmprow">
            <span>Slot A</span>
            <span className="lm-gm__cmpbar"><span style={{ width: `${keep * 100}%`, background: 'var(--sb-accent)' }} /></span>
            <b>{hidden ? '?' : pct(keep)}</b>
          </div>
          <p className="lm-note">How much of what <em>keys</em> put in is still there.</p>
        </div>
      ) : null}
    </div>
  )
}

function SlotCard({ id, old, slot, now, h, hideF }: { id: 'A' | 'B'; old: number; slot: Slot; now: number; h: number; hideF?: boolean }) {
  const info = SLOT_INFO[id]
  const span = 1 - info.min
  const pos = (v: number) => `${((v - info.min) / span) * 100}%`
  return (
    <div className={cx('lm-slot-card', `is-${id.toLowerCase()}`)}>
      <div className="lm-slot-card__head">
        <b>{info.name}</b>
        <span>{info.what}</span>
      </div>
      <div className="lm-eq" role="group" aria-label={`${info.name}: old ${fmt(old)}, forget gate ${hideF ? 'hidden' : fmt(slot.f)}, input gate ${fmt(slot.i)}, candidate ${fmt(slot.g, 1)}, new ${hideF ? 'hidden' : fmt(now)}`}>
        <Cell cap="old" v={fmt(old)} />
        <span className="lm-op">×</span>
        <Cell cap="forget" v={hideF ? '?' : fmt(slot.f)} tone="f" />
        <span className="lm-op">+</span>
        <Cell cap="input" v={fmt(slot.i)} tone="i" />
        <span className="lm-op">×</span>
        <Cell cap="idea" v={fmt(slot.g, 1)} tone="g" />
        <span className="lm-op">=</span>
        <Cell cap="new" v={hideF ? '?' : fmt(now)} tone="new" />
      </div>
      <div className="lm-gauge" aria-hidden="true">
        <span className="lm-gauge__zero" style={{ left: pos(0) }} />
        <span
          className="lm-gauge__fill"
          style={hideF ? { width: 0 } : now >= 0 ? { left: pos(0), width: `${(now / span) * 100}%` } : { left: pos(now), width: `${(-now / span) * 100}%` }}
        />
        <span className="lm-gauge__end is-lo">{info.lo}</span>
        <span className="lm-gauge__end is-hi">{info.hi}</span>
      </div>
      <p className="lm-gm__out">
        Output gate <b>{fmt(slot.o, 1)}</b> shows <b>{hideF ? '?' : fmt(h)}</b>
        <span className="lm-gm__tail"> of it to the next layer</span>
      </p>
    </div>
  )
}

function Cell({ cap, v, tone }: { cap: string; v: string; tone?: 'f' | 'i' | 'g' | 'new' }) {
  return (
    <span className={cx('lm-eq__cell', tone && `is-${tone}`)}>
      <b>{v}</b>
      <i>{cap}</i>
    </span>
  )
}
