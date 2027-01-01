'use client'

// Act 2: words as points. A table of one-hot rows next to short dense vectors,
// and a map of words where nearness is meaning.

import React, { useMemo, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { dist, fmt, MAP_WORDS, PUPPY, type MapGroup } from './example'

// ---------------------------------------------------------------------------
// One-hot against dense
// ---------------------------------------------------------------------------

const SMALL = ['cat', 'dog', 'horse', 'chair', 'table', 'king']

const vec = (w: string): [number, number] => {
  const m = MAP_WORDS.find((x) => x.w === w)!
  return [m.x, m.y]
}
const cosine = (a: [number, number], b: [number, number]) =>
  (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))

/** Pick two words and compare the dot product of their one-hot rows with how alike their short vectors are. */
export function OneHotDense({ guessId = 'a2-onehot' }: { guessId?: string }) {
  const guessed = useResolved(guessId)
  const [a, setA] = useState('cat')
  const [b, setB] = useState('dog')
  const oneHotDot = a === b ? 1 : 0
  const alike = cosine(vec(a), vec(b))
  return (
    <div className="lm-oh">
      <div className="lm-oh__pick">
        <WordChips label="First word" value={a} onChange={setA} />
        <WordChips label="Second word" value={b} onChange={setB} />
      </div>
      <div className="lm-oh__cols">
        <div className="lm-oh__col">
          <p className="lm-label">One-hot: one slot per word</p>
          {[a, b].map((w, r) => (
            <div key={r} className="lm-oh__row">
              <span className="lm-oh__word">{w}</span>
              <span className="lm-oh__cells" role="img" aria-label={`${w}: a 1 in its own slot, 0 everywhere else`}>
                {SMALL.map((s) => (
                  <span key={s} className={cx('lm-oh__cell', s === w && 'is-on')}>
                    {s === w ? 1 : 0}
                  </span>
                ))}
              </span>
            </div>
          ))}
          <p className="lm-oh__result">
            Dot product <b>{guessed || a === b ? oneHotDot : '?'}</b>
          </p>
          <p className="lm-note">
            {a === b ? 'Same word, same slot.' : guessed ? 'Different slots never line up, so it is always 0.' : 'Answer the question above to see it.'}
          </p>
        </div>
        <div className="lm-oh__col">
          <p className="lm-label">Dense: two numbers per word</p>
          {[a, b].map((w, r) => (
            <div key={r} className="lm-oh__row">
              <span className="lm-oh__word">{w}</span>
              <span className="lm-oh__cells" role="img" aria-label={`${w}: ${vec(w).join(', ')}`}>
                {vec(w).map((x, i) => (
                  <span key={i} className="lm-oh__cell is-dense">
                    {fmt(x)}
                  </span>
                ))}
              </span>
            </div>
          ))}
          <p className="lm-oh__result">
            How alike <b>{fmt(alike)}</b>
          </p>
          <div className="lm-oh__bar" aria-hidden="true">
            <span className="lm-oh__zero" />
            <span
              className={cx('lm-oh__fill', alike < 0 && 'is-neg')}
              style={alike >= 0 ? { left: '50%', width: `${alike * 50}%` } : { right: '50%', width: `${-alike * 50}%` }}
            />
          </div>
          <div className="lm-oh__scale" aria-hidden="true">
            <span>opposite</span>
            <span>unrelated</span>
            <span>same</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function WordChips({ label, value, onChange }: { label: string; value: string; onChange: (w: string) => void }) {
  return (
    <div className="lm-oh__chips" role="radiogroup" aria-label={label}>
      <span className="lm-label">{label}</span>
      <span className="lm-oh__chiprow">
        {SMALL.map((w) => (
          <button
            key={w}
            type="button"
            role="radio"
            aria-checked={w === value}
            className={cx('lm-pill', w === value && 'is-on')}
            onClick={() => onChange(w)}
          >
            {w}
          </button>
        ))}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The map
// ---------------------------------------------------------------------------

const X0 = -1.05
const X1 = 1.05
const Y0 = -1.05
const Y1 = 1.05
const px = (x: number) => ((x - X0) / (X1 - X0)) * 100
const py = (y: number) => ((Y1 - y) / (Y1 - Y0)) * 100

/** Crowded words put their label beside the dot, so no label sits on a neighbour. */
const LABEL_SIDE: Record<string, 'left' | 'right'> = { cat: 'left', puppy: 'left', dog: 'right' }

const GROUPS: MapGroup[] = ['animals', 'things', 'people', 'little words', 'verbs']

function groupBox(g: MapGroup) {
  const pts = MAP_WORDS.filter((m) => m.g === g)
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const pad = 0.12
  // wider sideways than up and down, so a word's label stays inside the box
  const padX = g === 'animals' ? 0.24 : 0.17
  return {
    left: px(Math.min(...xs) - padX),
    right: px(Math.max(...xs) + padX),
    top: py(Math.max(...ys) + pad),
    bottom: py(Math.min(...ys) - pad),
  }
}

const A = MAP_WORDS.find((m) => m.w === 'man')!
const B = MAP_WORDS.find((m) => m.w === 'woman')!
const C = MAP_WORDS.find((m) => m.w === 'king')!
const Q = MAP_WORDS.find((m) => m.w === 'queen')!

export type EmbeddingMapProps = {
  /** pick: the reader places "puppy" in a region. explore: tap any word to see its neighbours. */
  mode?: 'pick' | 'explore'
}

export function EmbeddingMap({ mode = 'explore' }: EmbeddingMapProps) {
  const pick = usePick()
  const picking = mode === 'pick' && !!pick
  const [sel, setSel] = useState('dog')
  const [view, setView] = useState<'near' | 'analogy'>('near')
  const points = useMemo(() => [...MAP_WORDS.map((m) => ({ w: m.w, x: m.x, y: m.y })), PUPPY], [])
  const showPuppy = !picking || !!pick?.resolved
  const visible = showPuppy ? points : points.filter((p) => p.w !== 'puppy')
  const me = visible.find((p) => p.w === sel) ?? visible[0]
  const quiet = picking && !pick?.resolved
  const nearest = useMemo(
    () =>
      visible
        .filter((p) => p.w !== me.w)
        .map((p) => ({ ...p, d: dist([me.x, me.y], [p.x, p.y]) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3),
    [visible, me],
  )
  // in pick mode, once resolved, show puppy's own neighbours
  const puppyMode = picking && pick?.resolved
  const focus = puppyMode ? visible.find((p) => p.w === 'puppy')! : me
  const lines = quiet
    ? []
    : puppyMode
    ? visible
        .filter((p) => p.w !== 'puppy')
        .map((p) => ({ ...p, d: dist([focus.x, focus.y], [p.x, p.y]) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3)
    : nearest
  const analogy = !picking && view === 'analogy'

  return (
    <div className="lm-map-wrap">
      {!picking ? (
        <Segmented
          label="What to show"
          value={view}
          onChange={setView}
          options={[
            { value: 'near', label: 'Nearest words' },
            { value: 'analogy', label: 'King, man, woman' },
          ]}
        />
      ) : null}
      <div className="lm-map" role="group" aria-label="A map of words. Words with similar meaning sit close together.">
        {picking
          ? GROUPS.map((g) => {
              const b = groupBox(g)
              const selected = pick!.selected.includes(g)
              const wrong = pick!.wrong.includes(g)
              const isAnswer = pick!.resolved && pick!.answer.includes(g)
              return (
                <button
                  key={g}
                  type="button"
                  aria-label={`the area of ${g}`}
                  disabled={pick!.resolved || wrong}
                  className={cx('lm-map__region', selected && 'is-selected', wrong && 'is-wrong', isAnswer && 'is-target')}
                  style={{ left: `${b.left}%`, top: `${b.top}%`, width: `${b.right - b.left}%`, height: `${b.bottom - b.top}%` }}
                  onClick={() => pick!.pick(g)}
                >
                  <span>{g}</span>
                </button>
              )
            })
          : null}
        <svg className="lm-map__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {analogy ? (
            <>
              <line x1={px(A.x)} y1={py(A.y)} x2={px(B.x)} y2={py(B.y)} className="lm-map__arrow is-q" />
              <line x1={px(C.x)} y1={py(C.y)} x2={px(Q.x)} y2={py(Q.y)} className="lm-map__arrow is-q" />
              <line x1={px(A.x)} y1={py(A.y)} x2={px(C.x)} y2={py(C.y)} className="lm-map__arrow is-k" />
              <line x1={px(B.x)} y1={py(B.y)} x2={px(Q.x)} y2={py(Q.y)} className="lm-map__arrow is-k" />
            </>
          ) : (
            lines.map((n) => (
              <line key={n.w} x1={px(focus.x)} y1={py(focus.y)} x2={px(n.x)} y2={py(n.y)} className="lm-map__link" />
            ))
          )}
        </svg>
        {visible.map((p) => {
          const isPuppy = p.w === 'puppy'
          const isFocus = !quiet && !analogy && p.w === focus.w
          const isNear = !analogy && lines.some((n) => n.w === p.w)
          const inAnalogy = analogy && ['man', 'woman', 'king', 'queen'].includes(p.w)
          const Tag = picking ? 'span' : 'button'
          return (
            <Tag
              key={p.w}
              {...(Tag === 'button'
                ? { type: 'button' as const, onClick: () => { setSel(p.w); setView('near') }, 'aria-pressed': isFocus }
                : {})}
              className={cx('lm-dot', !quiet && LABEL_SIDE[p.w] && `is-${LABEL_SIDE[p.w]}`, isPuppy && 'is-puppy', isFocus && 'is-focus', isNear && 'is-near', inAnalogy && 'is-analogy', analogy && !inAnalogy && 'is-dim')}
              style={{ left: `${px(p.x)}%`, top: `${py(p.y)}%` }}
            >
              <i aria-hidden="true" />
              <span>{p.w}</span>
            </Tag>
          )
        })}
      </div>
      <div className="lm-map__read" aria-live="polite">
        {analogy ? (
          <p>
            <b>king</b> − <b>man</b> + <b>woman</b>: take the step from <b>man</b> to <b>woman</b> and add it to <b>king</b>. You land on{' '}
            <b>queen</b>.
          </p>
        ) : quiet ? null : (
          <>
            <p>
              Nearest to <b>{focus.w}</b>
            </p>
            <ol>
              {lines.map((n) => (
                <li key={n.w}>
                  <span>{n.w}</span>
                  <i>{fmt(n.d)} away</i>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}

