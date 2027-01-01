'use client'

// Small pieces shared by the figures of this post.

import React from 'react'
import { cx } from '@/components/story/util'

export type Tone = 'target' | 'draft' | 'out' | 'warn' | 'plain'

/** One horizontal bar on a 0..max scale, with its number at the end. */
export function Bar({
  value,
  tone = 'plain',
  max = 1,
  text,
  ghost,
  className,
}: {
  value: number
  tone?: Tone
  max?: number
  text?: string
  /** A second, outlined bar behind the first (for "what it should have been"). */
  ghost?: number
  className?: string
}) {
  const w = (v: number) => `${Math.max(0, Math.min(1, v / max)) * 100}%`
  return (
    <span className={cx('sd-bar', className)}>
      <span className="sd-bar__track">
        {ghost != null ? <span className="sd-bar__ghost" style={{ width: w(ghost) }} /> : null}
        <span className={cx('sd-bar__fill', `is-${tone}`)} style={{ width: w(value) }} />
      </span>
      <span className="sd-bar__num">{text ?? value.toFixed(2)}</span>
    </span>
  )
}

/** A small key explaining the colours of a figure. */
export function Key({ items }: { items: { tone: Tone; label: string }[] }) {
  return (
    <p className="sd-key">
      {items.map((it) => (
        <span key={it.label} className="sd-key__item">
          <i className={cx('sd-key__sw', `is-${it.tone}`)} aria-hidden="true" />
          {it.label}
        </span>
      ))}
    </p>
  )
}

/** Two sets of bars side by side for the same tokens. */
export function DistCompare({
  rows,
  aLabel,
  bLabel,
  aTone,
  bTone,
  label,
}: {
  rows: { token: string; a: number; b: number }[]
  aLabel: string
  bLabel: string
  aTone: Tone
  bTone: Tone
  label: string
}) {
  return (
    <div className="sd-cmp" role="group" aria-label={label}>
      <Key items={[{ tone: aTone, label: aLabel }, { tone: bTone, label: bLabel }]} />
      {rows.map((r) => (
        <div key={r.token} className="sd-cmp__row">
          <span className="sd-cmp__tok">{r.token}</span>
          <span className="sd-cmp__bars">
            <Bar value={r.a} tone={aTone} text={`${Math.round(r.a * 100)}%`} />
            <Bar value={r.b} tone={bTone} text={`${Math.round(r.b * 100)}%`} />
          </span>
        </div>
      ))}
    </div>
  )
}
