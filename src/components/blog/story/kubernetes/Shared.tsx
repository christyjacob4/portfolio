'use client'

// Pieces the figures of this post share: a terminal that says what it is, a row
// of chips that wraps on a phone, and a code box with lit lines. Not exported
// through lazy.tsx (it holds no figure).

import React, { useEffect, useRef } from 'react'
import { cx } from '@/components/story/util'

export type TermLine = {
  kind: 'cmd' | 'out' | 'err' | 'note'
  text: string
  prompt?: string
}

/** A terminal. It always says that it is simulated. */
export function Term({ title, lines, className }: { title: string; lines: TermLine[]; className?: string }) {
  const body = useRef<HTMLDivElement>(null)
  // Like a real terminal, show the newest output.
  useEffect(() => {
    const el = body.current
    if (el && lines.length > 1) el.scrollTop = el.scrollHeight
  }, [lines.length])
  return (
    <div className={cx('k8-term', className)}>
      <div className="k8-term__bar">
        <span className="k8-term__title">{title}</span>
        <span className="k8-term__tag">Simulated: nothing runs here</span>
      </div>
      <div ref={body} className="k8-term__body" role="log" aria-label={`${title}, simulated`} tabIndex={0}>
        {lines.map((l, i) => (
          <div key={i} className={cx('k8-term__line', `is-${l.kind}`, l.text.length > 150 && 'is-long')}>
            {l.kind === 'cmd' ? <span className="k8-term__prompt">{l.prompt ?? '$'}</span> : null}
            <span className="k8-term__text">{l.text || ' '}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Turn a command and its output into terminal lines. */
export function termLines(cmd: string, out: string, err = false, prompt = '$'): TermLine[] {
  const lines: TermLine[] = [{ kind: 'cmd', text: cmd, prompt }]
  if (out) out.split('\n').forEach((t) => lines.push({ kind: err ? 'err' : 'out', text: t }))
  return lines
}

/** A row of choices that wraps on a phone. One is on at a time. */
export function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: NoInfer<T>; label: React.ReactNode }[]
  onChange: (v: NoInfer<T>) => void
}) {
  return (
    <div className="k8-chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={cx('k8-chip', o.value === value && 'is-on')}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            const i = options.findIndex((x) => x.value === value)
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault()
              onChange(options[(i + 1) % options.length].value)
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault()
              onChange(options[(i - 1 + options.length) % options.length].value)
            }
          }}
          tabIndex={o.value === value ? 0 : -1}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Manifest lines with some of them lit. */
export function Yaml({ lines, lit = [], label }: { lines: string[]; lit?: number[]; label: string }) {
  return (
    <pre className="k8-yaml" aria-label={label} tabIndex={0}>
      {lines.map((l, i) => (
        <span key={i} className={cx('k8-yaml__line', lit.includes(i) && 'is-lit')}>
          {l || ' '}
          {'\n'}
        </span>
      ))}
    </pre>
  )
}
