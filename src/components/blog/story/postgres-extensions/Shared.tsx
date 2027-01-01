'use client'

// Pieces the figures of this post share: a code box with lit lines, a recorded
// terminal, a row of chips, and the strip of four files that shows where we are.
// Not exported through lazy.tsx (it holds no figure).

import React from 'react'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import {
  FILE_IDS,
  FILE_NAME,
  FILE_ROLE,
  FILE_SHORT,
  LINES,
  MARKS,
  TIE_COLOR_VAR,
  type FileId,
  type TieId,
} from './example'

export type Span = { text: string; color?: string; weight?: boolean }

/** Cut a line into pieces, colouring the first occurrence of each given text. */
export function segment(line: string, marks: { text: string; color: string }[]): React.ReactNode[] {
  const found = marks
    .map((m) => ({ ...m, at: line.indexOf(m.text) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at)
  const out: React.ReactNode[] = []
  let pos = 0
  found.forEach((m, i) => {
    if (m.at < pos) return
    if (m.at > pos) out.push(line.slice(pos, m.at))
    out.push(
      <span key={i} className="pg-mark" style={{ ['--m' as string]: m.color }}>
        {m.text}
      </span>,
    )
    pos = m.at + m.text.length
  })
  if (pos < line.length) out.push(line.slice(pos))
  return out.length ? out : [' ']
}

/** The marks of one tie that sit on one line of one file. */
export function marksFor(file: FileId, line: number, ties: TieId[]) {
  return MARKS.filter((m) => m.file === file && m.line === line && ties.includes(m.tie)).map((m) => ({
    text: m.text,
    color: TIE_COLOR_VAR[m.tie],
  }))
}

/** The same text, with a place to wrap after each opening bracket. */
function softBreaks(text: string): React.ReactNode[] {
  return text.split('(').map((part, j, all) => (
    <React.Fragment key={j}>
      {part}
      {j < all.length - 1 ? (
        <>
          (<wbr />
        </>
      ) : null}
    </React.Fragment>
  ))
}

/**
 * Code with line numbers. `lit` lines glow (the part under discussion), `faded`
 * lines step back. `ties` colours the places where files must agree.
 */
export function Code({
  file,
  lines,
  lit = [],
  faded = false,
  ties = [],
  only,
  numbers = true,
  className,
  onLine,
  soft = false,
}: {
  file?: FileId
  lines?: string[]
  lit?: number[]
  /** Dim every line that is not lit. */
  faded?: boolean
  ties?: TieId[]
  /** Show only these line numbers, with a gap marker between runs. */
  only?: number[]
  numbers?: boolean
  className?: string
  onLine?: (n: number) => void
  /** Allow a long line to wrap after an opening bracket, so it breaks at a sensible place. */
  soft?: boolean
}) {
  const src = lines ?? (file ? LINES[file] : [])
  const rows: React.ReactNode[] = []
  let prev = 0
  src.forEach((text, i) => {
    const n = i + 1
    if (only && !only.includes(n)) return
    if (only && prev && n > prev + 1) {
      rows.push(
        <div className="pg-code__gap" key={`g${n}`} aria-hidden="true">
          <span className="pg-code__n">⋮</span>
        </div>,
      )
    }
    prev = n
    const isLit = lit.includes(n)
    const marks = file ? marksFor(file, n, ties) : []
    const isComment = /^\s*(--|#|\/\/)/.test(text)
    rows.push(
      <div
        key={n}
        className={cx('pg-code__line', isLit && 'is-lit', faded && !isLit && 'is-faded', isComment && 'is-comment', !text.trim() && 'is-blank')}
        onMouseEnter={onLine ? () => onLine(n) : undefined}
      >
        {numbers ? <span className="pg-code__n">{n}</span> : null}
        <span className="pg-code__t">{marks.length ? segment(text, marks) : soft ? softBreaks(text) : text || ' '}</span>
      </div>,
    )
  })
  return <div className={cx('pg-code', className)}>{rows}</div>
}

/** What kind of terminal this is, said on the terminal itself. */
export type TermKind = 'recorded' | 'simulated'

export type TermLine = { kind: 'cmd' | 'out' | 'err' | 'note' | 'add'; text: string; prompt?: string }

/** Turn a recorded command and output into lines. */
export function recordedLines(cmd: string, out: string, prompt = 'root=#'): TermLine[] {
  const lines: TermLine[] = [{ kind: 'cmd', text: cmd, prompt }]
  out.split('\n').forEach((t) => {
    lines.push({ kind: /^(ERROR|FATAL|PANIC|HINT|DETAIL|LINE|server closed|\s*This probably|\s*before or|connection to server)/.test(t) || /^\s+\^$/.test(t) ? 'err' : 'out', text: t })
  })
  return lines
}

export function Term({
  title,
  kind,
  lines,
  className,
}: {
  title: string
  kind: TermKind
  lines: TermLine[]
  className?: string
}) {
  return (
    <div className={cx('pg-term', className)}>
      <div className="pg-term__bar">
        <span className="pg-term__title">{title}</span>
        <span className="pg-term__tag">
          {kind === 'simulated' ? 'Simulated: nothing runs here' : 'Recorded from a real run'}
        </span>
      </div>
      <div className="pg-term__body" role="log" aria-label={`${title}, ${kind === 'simulated' ? 'simulated' : 'recorded'}`}>
        {lines.map((l, i) => (
          <div key={i} className={cx('pg-term__line', `is-${l.kind}`)}>
            {l.kind === 'cmd' ? <span className="pg-term__prompt">{l.prompt ?? '$'}</span> : null}
            <span className="pg-term__text">{l.text || ' '}</span>
          </div>
        ))}
      </div>
    </div>
  )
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
  options: { value: NoInfer<T>; label: React.ReactNode; color?: string }[]
  onChange: (v: NoInfer<T>) => void
}) {
  return (
    <div className="pg-chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={cx('pg-chip', o.value === value && 'is-on')}
          style={o.color ? ({ ['--m' as string]: o.color } as React.CSSProperties) : undefined}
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
          {o.color ? <i className="pg-chip__dot" aria-hidden="true" /> : null}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * The four files in a row, with the ones in play lit. In a <Pick> question the
 * chips are the buttons ("which file is being read?").
 */
export function FileStrip({
  lit = [],
  note,
  compact = false,
}: {
  lit?: FileId[]
  note?: string
  compact?: boolean
}) {
  const pick = usePick()
  return (
    <div className={cx('pg-strip', compact && 'is-compact')} role="group" aria-label="The four files">
      {FILE_IDS.map((id) => {
        const isLit = lit.includes(id)
        const selected = pick?.selected.includes(id)
        const wrong = pick?.wrong.includes(id)
        const isAnswer = pick?.resolved && pick.answer.includes(id)
        const inner = (
          <>
            <span className="pg-strip__name">{compact ? FILE_SHORT[id] : FILE_NAME[id]}</span>
            {compact ? null : <span className="pg-strip__role">{FILE_ROLE[id]}</span>}
          </>
        )
        const cls = cx('pg-strip__chip', isLit && 'is-lit', selected && 'is-selected', wrong && 'is-wrong', isAnswer && 'is-answer')
        return pick && !pick.resolved ? (
          <button key={id} type="button" className={cls} onClick={() => pick.pick(id)} disabled={wrong} aria-label={`${FILE_NAME[id]}: ${FILE_ROLE[id]}`}>
            {inner}
          </button>
        ) : (
          <div key={id} className={cls}>
            {inner}
          </div>
        )
      })}
      {note ? <p className="pg-strip__note">{note}</p> : null}
    </div>
  )
}
