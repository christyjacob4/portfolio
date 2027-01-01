'use client'

// Components that live in the running text: pointing at a figure, a
// scrubbable number, folded maths or code, and margin notes.

import React, { useRef } from 'react'
import { usePoint, useStory, useStoryValue } from './store'
import { cx } from './util'

/**
 * A phrase in the text that lights a part of a figure when hovered, focused
 * or tapped. The figure element calls usePoint(to) with the same key.
 *
 *   The score for <Point to="score:animal">animal</Point> is the largest.
 */
export function Point({
  to,
  children,
  tone,
}: {
  to: string
  children: React.ReactNode
  /** Colour of the underline: one of the figure palette roles. */
  tone?: 'accent' | 'q' | 'k' | 'v' | 'warn'
}) {
  const { active, on, off } = usePoint(to)
  return (
    <button
      type="button"
      className={cx('sb-point', active && 'is-on', tone && `sb-tone-${tone}`)}
      onMouseEnter={on}
      onMouseLeave={off}
      onFocus={on}
      onBlur={off}
      onClick={() => (active ? off() : on())}
      aria-pressed={active}
    >
      {children}
    </button>
  )
}

/**
 * A number in the text the reader can drag (or change with the arrow keys).
 * Figures read the same value with useStoryValue(name, initial).
 *
 *   With vectors of <Scrub name="d" min={4} max={512} initial={64} scale="log" /> numbers...
 */
export function Scrub({
  name,
  min,
  max,
  initial,
  step = 1,
  scale = 'linear',
  label,
  unit,
  format,
}: {
  /** Shared key, the same one the figure reads. */
  name: string
  min: number
  max: number
  initial: number
  step?: number
  /** 'log' moves evenly through powers (good for sizes like 4...512). */
  scale?: 'linear' | 'log'
  /** What the number is, for screen readers ("vector size"). */
  label: string
  unit?: string
  format?: 'int' | 'fixed1' | 'fixed2'
}) {
  const [value, setValue] = useStoryValue(name, initial)
  const start = useRef<{ x: number; t: number } | null>(null)

  const toT = (v: number) =>
    scale === 'log' ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)
  const fromT = (t: number) => {
    const c = Math.min(1, Math.max(0, t))
    const raw = scale === 'log' ? min * Math.pow(max / min, c) : min + c * (max - min)
    const snapped = Math.round(raw / step) * step
    return Math.min(max, Math.max(min, snapped))
  }
  const show = (v: number) =>
    format === 'fixed1' ? v.toFixed(1) : format === 'fixed2' ? v.toFixed(2) : String(Math.round(v))

  function nudge(dir: 1 | -1, big = false) {
    if (scale === 'log') {
      const t = toT(value) + dir * (big ? 0.2 : 0.05)
      setValue(fromT(t))
    } else setValue(fromT(toT(value) + (dir * (big ? 10 : 1) * step) / (max - min)))
  }

  return (
    <span
      className="sb-scrub"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${show(value)}${unit ? ` ${unit}` : ''}`}
      onPointerDown={(e) => {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        start.current = { x: e.clientX, t: toT(value) }
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        // 240px of drag covers the whole range.
        setValue(fromT(start.current.t + (e.clientX - start.current.x) / 240))
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault()
          nudge(1, e.shiftKey)
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault()
          nudge(-1, e.shiftKey)
        } else if (e.key === 'Home') {
          e.preventDefault()
          setValue(min)
        } else if (e.key === 'End') {
          e.preventDefault()
          setValue(max)
        }
      }}
    >
      <span className="sb-scrub__arrow" aria-hidden="true">
        ‹
      </span>
      {show(value)}
      {unit ? <span className="sb-scrub__unit"> {unit}</span> : null}
      <span className="sb-scrub__arrow" aria-hidden="true">
        ›
      </span>
    </span>
  )
}

/**
 * Maths or code the reader can fold away. Follows the depth switch in the
 * map ("Maths and code: show / hide"); until the reader uses the switch,
 * each block starts as the author set it with `open`.
 * It is a native <details>, so it works before JavaScript loads.
 */
export function Deep({
  label,
  kind = 'code',
  open: defaultOpen = false,
  children,
}: {
  /** What is inside, as a noun phrase: "The attention function in PyTorch". */
  label: string
  kind?: 'code' | 'maths'
  /** Start open (for short, central listings). */
  open?: boolean
  children: React.ReactNode
}) {
  const { progress, hydrated } = useStory()
  const depth = hydrated ? progress.depth : null
  const forced = depth === 'show' ? true : depth === 'hide' ? false : null
  const [own, setOwn] = React.useState<{ depth: typeof depth; open: boolean } | null>(null)
  // The reader's own toggle wins until the depth switch changes again.
  const open = own && own.depth === depth ? own.open : forced ?? defaultOpen
  return (
    <details
      className={cx('sb-deep', `sb-deep--${kind}`)}
      open={open}
      onToggle={(e) => {
        const now = e.currentTarget.open
        if (now !== open) setOwn({ depth, open: now })
      }}
    >
      <summary className="sb-deep__summary">
        <span className="sb-deep__kind">{kind === 'code' ? 'Code' : 'Maths'}</span>
        <span className="sb-deep__label">{label}</span>
        <span className="sb-deep__chev" aria-hidden="true" />
      </summary>
      <div className="sb-deep__body">{children}</div>
    </details>
  )
}

/**
 * A margin note: a side remark, a source, a definition. In the right margin
 * on wide screens; an indented aside in the text column elsewhere.
 * It renders a <span role="note"> so it can sit inside a paragraph, next to
 * the sentence it belongs to, without breaking the HTML.
 */
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <span className="sb-note" role="note">
      {children}
    </span>
  )
}
