'use client'

// Drag-to-sort and drag-to-match. Both work by pointer (mouse, touch, pen)
// and by keyboard, and neither needs drag at all: sorting has arrow keys,
// matching has "pick up, then put down" by tap or Enter.

import React, { useId, useRef, useState } from 'react'
import { cx, inline, plain } from '../util'
import { QuestionFrame, useTutor, type BaseQuestionProps } from './Frame'

// ---------------------------------------------------------------------------
// SortableList: a controlled, reorderable list. Figures use it too.
// ---------------------------------------------------------------------------

export type SortItem = { id: string; label: React.ReactNode }

export function SortableList({
  items,
  order,
  onChange,
  direction = 'vertical',
  disabled = false,
  label,
  renderItem,
  className,
}: {
  items: SortItem[]
  /** Item ids in their current order. */
  order: string[]
  onChange: (order: string[]) => void
  direction?: 'vertical' | 'horizontal'
  disabled?: boolean
  /** Accessible name for the list ("Words of the sentence"). */
  label: string
  /** Optional custom content under each item (figures draw strips here). */
  renderItem?: (item: SortItem, index: number) => React.ReactNode
  className?: string
}) {
  const refs = useRef<Record<string, HTMLLIElement | null>>({})
  const [dragging, setDragging] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const byId = Object.fromEntries(items.map((i) => [i.id, i]))
  const instrId = useId()

  function move(id: string, to: number) {
    const from = order.indexOf(id)
    if (from < 0 || to < 0 || to >= order.length || to === from) return
    const next = order.slice()
    next.splice(from, 1)
    next.splice(to, 0, id)
    onChange(next)
    setAnnounce(`${plain(byId[id].label)}, position ${to + 1} of ${order.length}`)
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    if (disabled || e.button > 0) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDragging(id)
  }
  function onPointerMove(e: React.PointerEvent, id: string) {
    if (dragging !== id) return
    // Move to whichever slot centre is nearest the pointer (works when the row wraps).
    let best = -1
    let bestD = Infinity
    order.forEach((oid, i) => {
      const el = refs.current[oid]
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    if (best >= 0) move(id, best)
  }
  function onPointerUp() {
    setDragging(null)
  }
  function onKeyDown(e: React.KeyboardEvent, id: string) {
    if (disabled) return
    const i = order.indexOf(id)
    const back = direction === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
    const fwd = direction === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
    if (e.key === back || (direction === 'horizontal' && e.key === 'ArrowUp')) {
      e.preventDefault()
      move(id, i - 1)
    } else if (e.key === fwd || (direction === 'horizontal' && e.key === 'ArrowDown')) {
      e.preventDefault()
      move(id, i + 1)
    }
  }

  return (
    <div className={cx('sb-sort', `sb-sort--${direction}`, className)}>
      <p id={instrId} className="sb-visually-hidden">
        Drag to reorder, or focus an item and use the arrow keys to move it.
      </p>
      <ol aria-label={label} aria-describedby={instrId} className="sb-sort__list">
        {order.map((id, i) => {
          const item = byId[id]
          if (!item) return null
          return (
            <li
              key={id}
              ref={(el) => {
                refs.current[id] = el
              }}
              className={cx('sb-sort__item', dragging === id && 'is-dragging')}
            >
              <button
                type="button"
                className="sb-sort__handle"
                disabled={disabled}
                aria-roledescription="sortable item"
                aria-label={`${plain(item.label)}, position ${i + 1} of ${order.length}`}
                onPointerDown={(e) => onPointerDown(e, id)}
                onPointerMove={(e) => onPointerMove(e, id)}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={(e) => onKeyDown(e, id)}
              >
                {direction === 'vertical' ? (
                  <span className="sb-sort__grip" aria-hidden="true" />
                ) : null}
                <span>{inline(item.label)}</span>
              </button>
              {renderItem ? renderItem(item, i) : null}
            </li>
          )
        })}
      </ol>
      <p className="sb-visually-hidden" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sort question
// ---------------------------------------------------------------------------

export type SortProps = BaseQuestionProps & {
  /** Items in the RIGHT order. They are shown in `start` order (or reversed if not given). */
  items: SortItem[]
  /** Item ids in the order they start in. */
  start?: string[]
  direction?: 'vertical' | 'horizontal'
  /** Narrower question after a wrong order. */
  narrower?: React.ReactNode
  /** Words at the two ends ("smallest", "largest"). */
  ends?: [string, string]
}

export function Sort(props: SortProps) {
  const { items, kind = 'try', direction = 'vertical' } = props
  const tutor = useTutor(props)
  const { status } = tutor
  const resolved = status === 'right' || status === 'shown'
  const right = items.map((i) => i.id)
  const [order, setOrder] = useState<string[]>(props.start ?? right.slice().reverse())

  function check() {
    const ok = order.every((id, i) => id === right[i])
    tutor.submit(ok, order, !!props.narrower)
  }

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={props.prompt}
      narrower={props.narrower}
      answer={
        <>
          <span className="sb-q__answer-label">Answer:</span>{' '}
          {items.map((it, k) => (
            <React.Fragment key={it.id}>
              {k > 0 ? ', then ' : null}
              {inline(it.label)}
            </React.Fragment>
          ))}
          .
        </>
      }
      explain={props.children}
    >
      {props.ends ? <div className="sb-sort__end">{props.ends[0]}</div> : null}
      <SortableList
        items={items}
        order={resolved ? right : order}
        onChange={setOrder}
        direction={direction}
        disabled={resolved}
        label="Items to put in order"
      />
      {props.ends ? <div className="sb-sort__end">{props.ends[1]}</div> : null}
      {!resolved ? (
        <div className="sb-q__actions">
          <button type="button" className="sb-btn" onClick={check}>
            Check the order
          </button>
        </div>
      ) : null}
    </QuestionFrame>
  )
}

// ---------------------------------------------------------------------------
// Match question: put each item in the right place
// ---------------------------------------------------------------------------

export type MatchItem = {
  id: string
  label: React.ReactNode
  /** The target id it belongs to. */
  target: string
  /** Narrower question when this item is put in the wrong place. */
  narrower?: React.ReactNode
}
export type MatchTarget = { id: string; label: React.ReactNode; note?: React.ReactNode }

export type MatchProps = BaseQuestionProps & {
  items: MatchItem[]
  targets: MatchTarget[]
}

export function Match(props: MatchProps) {
  const { items, targets, kind = 'apply' } = props
  const tutor = useTutor(props)
  const { status, attempts } = tutor
  const resolved = status === 'right' || status === 'shown'
  const [placed, setPlaced] = useState<Record<string, string>>({})
  const [held, setHeld] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null)
  const startRef = useRef<{ x: number; y: number } | null>(null)

  const shown: Record<string, string> = resolved
    ? Object.fromEntries(items.map((i) => [i.id, i.target]))
    : placed
  const lastWrong = [...attempts].reverse().find((a) => !a.ok)
  const wrongIds =
    status === 'retry' && lastWrong ? Object.keys((lastWrong.v as Record<string, string>) ?? {}).filter((id) => (lastWrong.v as Record<string, string>)[id] !== items.find((i) => i.id === id)?.target) : []

  function put(itemId: string, targetId: string | null) {
    setPlaced((p) => {
      const n = { ...p }
      if (targetId) n[itemId] = targetId
      else delete n[itemId]
      return n
    })
    setHeld(null)
  }

  function check() {
    const ok = items.every((i) => placed[i.id] === i.target)
    const firstWrong = items.find((i) => placed[i.id] !== i.target)
    tutor.submit(ok, placed, !!firstWrong?.narrower)
    // Send the misplaced ones back to the tray; keep the ones that are right.
    if (!ok)
      setPlaced((p) =>
        Object.fromEntries(
          Object.entries(p).filter(([id, t]) => items.find((i) => i.id === id)?.target === t),
        ),
      )
  }

  // Pointer drag: drop onto whatever target is under the pointer.
  function onPointerDown(e: React.PointerEvent, id: string) {
    if (resolved || e.button > 0) return
    startRef.current = { x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: React.PointerEvent, id: string) {
    const s = startRef.current
    if (!s) return
    if (drag || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) {
      setDrag({ id, x: e.clientX, y: e.clientY })
    }
  }
  function onPointerUp(e: React.PointerEvent, id: string) {
    const wasDrag = !!drag
    startRef.current = null
    setDrag(null)
    if (!wasDrag) return
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const bin = el?.closest('[data-match-target]') as HTMLElement | null
    if (bin) put(id, bin.dataset.matchTarget!)
    else if (el?.closest('[data-match-tray]')) put(id, null)
  }

  const narrower =
    status === 'retry' ? items.find((i) => wrongIds.includes(i.id))?.narrower : null
  const unplaced = items.filter((i) => !shown[i.id])

  const chip = (i: MatchItem) => {
    const wrong = status === 'retry' && wrongIds.includes(i.id) && !placed[i.id]
    return (
      <button
        key={i.id}
        type="button"
        className={cx(
          'sb-chip',
          held === i.id && 'is-held',
          drag?.id === i.id && 'is-dragging',
          wrong && 'is-tried',
          resolved && 'is-right',
        )}
        disabled={resolved}
        aria-pressed={held === i.id}
        onClick={() => {
          if (drag) return
          setHeld((h) => (h === i.id ? null : i.id))
        }}
        onPointerDown={(e) => onPointerDown(e, i.id)}
        onPointerMove={(e) => onPointerMove(e, i.id)}
        onPointerUp={(e) => onPointerUp(e, i.id)}
        onPointerCancel={() => {
          startRef.current = null
          setDrag(null)
        }}
        style={
          drag?.id === i.id
            ? { position: 'fixed', left: drag.x, top: drag.y, transform: 'translate(-50%, -50%)', zIndex: 50, pointerEvents: 'none' }
            : undefined
        }
      >
        {inline(i.label)}
      </button>
    )
  }

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={props.prompt}
      narrower={narrower}
      answer={
        <>
          <span className="sb-q__answer-label">Answer:</span>{' '}
          {items.map((it, k) => (
            <React.Fragment key={it.id}>
              {k > 0 ? '; ' : null}
              {inline(it.label)} → {inline(targets.find((t) => t.id === it.target)?.label)}
            </React.Fragment>
          ))}
          .
        </>
      }
      explain={props.children}
      wide
    >
      <div className="sb-match">
        <div className="sb-match__tray" data-match-tray="">
          {unplaced.length ? (
            unplaced.map(chip)
          ) : (
            <span className="sb-q__hint">{resolved ? '' : 'All placed. Check when ready.'}</span>
          )}
        </div>
        <p className="sb-q__hint sb-match__how">
          {held
            ? 'Now choose where it goes.'
            : 'Drag each one to where it fits, or tap it and then tap the place.'}
        </p>
        <div className="sb-match__targets">
          {targets.map((t) => (
            <div
              key={t.id}
              className={cx('sb-match__target', held && 'is-ready')}
              data-match-target={t.id}
            >
              <button
                type="button"
                className="sb-match__drop"
                disabled={resolved || !held}
                onClick={() => held && put(held, t.id)}
                aria-label={held ? `Put it in ${plain(t.label)}` : plain(t.label)}
              >
                <span className="sb-match__name">{inline(t.label)}</span>
                {t.note ? <span className="sb-match__note">{inline(t.note)}</span> : null}
              </button>
              <div className="sb-match__placed">
                {items.filter((i) => shown[i.id] === t.id).map(chip)}
              </div>
            </div>
          ))}
        </div>
        {!resolved ? (
          <div className="sb-q__actions">
            <button
              type="button"
              className="sb-btn"
              onClick={check}
              disabled={Object.keys(placed).length < items.length}
            >
              Check
            </button>
          </div>
        ) : null}
      </div>
    </QuestionFrame>
  )
}
