'use client'

// The running sentence, drawn as words with arcs from "it". Words are real
// text that wraps like text; the arcs are measured from the words after
// layout, so the figure works at any width.

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import {
  ANIMAL_INDEX,
  IT_INDEX,
  IT_WEIGHTS_TIRED,
  IT_WEIGHTS_WIDE,
  STREET_INDEX,
  TIRED,
  WIDE,
} from './example'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

type Pt = { x: number; y: number; w: number; h: number }

function useWordPositions(count: number) {
  const wrap = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLElement | null)[]>([])
  const [pts, setPts] = useState<Pt[]>([])
  const measure = useCallback(() => {
    const W = wrap.current?.getBoundingClientRect()
    if (!W) return
    setPts(
      refs.current.slice(0, count).map((el) => {
        if (!el) return { x: 0, y: 0, w: 0, h: 0 }
        const r = el.getBoundingClientRect()
        return { x: r.left - W.left + r.width / 2, y: r.top - W.top, w: r.width, h: r.height }
      }),
    )
  }, [count])
  useIso(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (wrap.current) ro.observe(wrap.current)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => ro.disconnect()
  }, [measure])
  return { wrap, refs, pts }
}

/** Where an arc from `a` lands on `b`. A word on an earlier line is reached from below, so the
 *  arc never runs through its letters (`below` leaves room for a percentage label). */
function arcEnd(a: Pt, b: Pt, below: number) {
  const earlier = b.y < a.y - 4
  return { x: b.x, y: earlier ? b.y + b.h + below + 3 : b.y - 2, earlier }
}

function arcPath(a: Pt, b: Pt, below: number) {
  const dx = Math.abs(b.x - a.x)
  const sameLine = Math.abs(a.y - b.y) < 4
  const end = arcEnd(a, b, below)
  if (end.earlier) {
    const k = Math.max(10, (a.y - 2 - end.y) * 0.5)
    return `M ${a.x} ${a.y - 2} C ${a.x} ${a.y - 2 - k}, ${end.x} ${end.y + k}, ${end.x} ${end.y}`
  }
  const h = sameLine ? Math.min(52, 16 + dx * 0.16) : 34
  return `M ${a.x} ${a.y - 2} C ${a.x} ${a.y - h}, ${end.x} ${b.y - h}, ${end.x} ${end.y}`
}

export type SentenceArcsProps = {
  tokens: string[]
  /** Index of the word the arcs leave from (default: "it"). */
  from?: number
  /** One arc to this word. */
  target?: number | null
  /** Or arcs to every word, thickness by weight. */
  weights?: number[] | null
  /** Show the weight as a percentage under each word. */
  showPercent?: boolean
  /** Words to underline faintly (e.g. the two candidates). */
  candidates?: number[]
  /** Make words clickable inside a <Pick> question. */
  pickable?: boolean
  /** Accessible description of what the arcs show. */
  label: string
}

/** A sentence with arcs from one word. Reused by several figures. */
export function SentenceArcs({
  tokens,
  from = IT_INDEX,
  target = null,
  weights = null,
  showPercent = false,
  candidates = [],
  pickable = false,
  label,
}: SentenceArcsProps) {
  const { wrap, refs, pts } = useWordPositions(tokens.length)
  const pick = usePick()
  const canPick = pickable && pick && !pick.resolved
  const arcs: { to: number; w: number }[] = weights
    ? weights.map((w, i) => ({ to: i, w })).filter((a) => a.to !== from && a.w >= 0.04)
    : target != null
      ? [{ to: target, w: 0.7 }]
      : []

  return (
    <div className="tf-sentence" ref={wrap} role="img" aria-label={label}>
      <svg className="tf-sentence__arcs" aria-hidden="true">
        {pts.length === tokens.length
          ? arcs.map((a) => (
              <g key={`${a.to}-${tokens[a.to]}`} className="tf-arc">
                <path
                  d={arcPath(pts[from], pts[a.to], showPercent ? 16 : 0)}
                  fill="none"
                  stroke={withAlpha(palette.accent, 0.3 + a.w * 0.7)}
                  strokeWidth={1 + a.w * 9}
                  strokeLinecap="round"
                />
                <circle cx={arcEnd(pts[from], pts[a.to], showPercent ? 16 : 0).x} cy={arcEnd(pts[from], pts[a.to], showPercent ? 16 : 0).y} r={2 + a.w * 3} fill={palette.accent} />
              </g>
            ))
          : null}
      </svg>
      <p className="tf-sentence__words">
        {tokens.map((t, i) => {
          const value = String(i)
          const isFrom = i === from
          const weight = weights?.[i]
          const selected = pick?.selected.includes(value)
          const wrong = pick?.wrong.includes(value)
          const isAnswer = pick?.resolved && pick.answer.includes(value)
          const cls = cx(
            'tf-word',
            isFrom && 'is-from',
            (target === i || isAnswer) && 'is-target',
            candidates.includes(i) && 'is-candidate',
            selected && 'is-selected',
            wrong && 'is-wrong',
          )
          const inner = (
            <>
              <span className="tf-word__text">{t}</span>
              {showPercent && weight != null && !isFrom ? (
                <span className="tf-word__pct">{Math.round(weight * 100)}%</span>
              ) : null}
            </>
          )
          return (
            <React.Fragment key={i}>
              {canPick && !isFrom ? (
                <button
                  type="button"
                  ref={(el) => {
                    refs.current[i] = el
                  }}
                  className={cls}
                  onClick={() => pick!.pick(value)}
                  disabled={wrong}
                  aria-pressed={selected}
                >
                  {inner}
                </button>
              ) : (
                <span
                  ref={(el) => {
                    refs.current[i] = el
                  }}
                  className={cls}
                >
                  {inner}
                </span>
              )}{' '}
            </React.Fragment>
          )
        })}
      </p>
    </div>
  )
}

/**
 * The opening puzzle: one sentence, two endings. The toggle swaps the last
 * word and the arc from "it" moves. With `weights`, the closing version:
 * arc thickness shows the (illustrative) attention from "it".
 */
export function SentencePair({ weights = false }: { weights?: boolean }) {
  const [ending, setEnding] = useState<'tired' | 'wide'>('tired')
  const tokens = ending === 'tired' ? TIRED : WIDE
  const w = ending === 'tired' ? IT_WEIGHTS_TIRED : IT_WEIGHTS_WIDE
  const ref = ending === 'tired' ? ANIMAL_INDEX : STREET_INDEX
  return (
    <div className="tf-pair">
      <Segmented
        label="Last word of the sentence"
        value={ending}
        onChange={setEnding}
        options={[
          { value: 'tired', label: '…too tired' },
          { value: 'wide', label: '…too wide' },
        ]}
      />
      <SentenceArcs
        tokens={tokens}
        target={weights ? null : ref}
        weights={weights ? w : null}
        showPercent={weights}
        label={
          weights
            ? `Attention from "it" when the sentence ends in "${ending}": most goes to "${tokens[ref]}".`
            : `When the sentence ends in "${ending}", "it" means the ${tokens[ref]}.`
        }
      />
      <p className="tf-pair__note">
        {weights ? (
          <>
            <strong>{Math.round(w[ref] * 100)}%</strong> of what <em>it</em> takes in comes from{' '}
            <em>{tokens[ref]}</em>.
          </>
        ) : (
          <>
            <em>it</em> = the <em>{tokens[ref]}</em>
          </>
        )}
      </p>
    </div>
  )
}

/**
 * Act 2's question: which word should "it" pull from? Click a word inside a
 * <Pick>. Once settled, the arc goes to the answer.
 */
export function PickTheWord() {
  const pick = usePick()
  return (
    <SentenceArcs
      tokens={TIRED}
      pickable
      target={pick?.resolved ? ANIMAL_INDEX : null}
      label="The sentence ending in tired. Click the word that it should take the most from."
    />
  )
}

export function BothEndings() {
  return (
    <div className="tf-both">
      <div>
        <p className="tf-both__label">Ends in <em>tired</em></p>
        <SentenceArcs
          tokens={TIRED}
          weights={IT_WEIGHTS_TIRED}
          label="Ending in tired: most of it's attention goes to animal."
        />
      </div>
      <div>
        <p className="tf-both__label">Ends in <em>wide</em></p>
        <SentenceArcs
          tokens={WIDE}
          weights={IT_WEIGHTS_WIDE}
          label="Ending in wide: most of it's attention goes to street."
        />
      </div>
    </div>
  )
}
