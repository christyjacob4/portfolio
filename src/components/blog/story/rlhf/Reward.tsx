'use client'

// Act 3: the reader is the annotator. Their five choices train a tiny scorer
// live; then the chance that one reply beats another, as a sigmoid of the gap.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import {
  FEATURE_NAMES,
  ORDER,
  PAIRS,
  REPLY,
  fmt,
  scoreWith,
  sigmoid,
  trainScorer,
  type ReplyId,
} from './example'
import { LineChart, ReplyText } from './Shared'

const SCORE_MIN = -2
const SCORE_MAX = 6.5

export function BeTheAnnotator() {
  const [picks, setPicks] = useState<(ReplyId | null)[]>(() => PAIRS.map(() => null))
  const firstOpen = picks.findIndex((p) => p === null)
  const [viewing, setViewing] = useState<number | null>(null)
  const cur = viewing ?? (firstOpen === -1 ? PAIRS.length - 1 : firstOpen)
  const pair = PAIRS[cur]
  const done = picks.filter(Boolean).length
  const w = useMemo(() => trainScorer(picks), [picks])
  const scores = ORDER.map((id) => scoreWith(w, id))
  const compared = new Set<ReplyId>()
  picks.forEach((p, i) => {
    if (p) {
      compared.add(PAIRS[i].a)
      compared.add(PAIRS[i].b)
    }
  })

  const choose = (id: ReplyId) => {
    setPicks((ps) => ps.map((p, i) => (i === cur ? id : p)))
    // move on to the next open comparison, if any
    const next = picks.findIndex((p, i) => p === null && i !== cur)
    setViewing(next === -1 ? cur : next)
  }

  const top = done ? scores.indexOf(Math.max(...scores)) : -1
  const topId = top >= 0 ? ORDER[top] : null
  const topNever = topId && !compared.has(topId)

  return (
    <div className="rf rf-ann">
      <div className="rf-ann__tabs" role="group" aria-label="The five comparisons">
        {PAIRS.map((_, i) => (
          <button
            key={i}
            type="button"
            className={cx('rf-ann__tab', i === cur && 'is-on', picks[i] && 'is-done')}
            aria-current={i === cur ? 'step' : undefined}
            aria-label={`Comparison ${i + 1}${picks[i] ? `, chosen: ${REPLY[picks[i]!].name}` : ', not chosen yet'}`}
            onClick={() => setViewing(i)}
          >
            {i + 1}
          </button>
        ))}
        <span className="rf-ann__count">
          {done === PAIRS.length ? 'All five compared' : `Comparison ${cur + 1} of ${PAIRS.length}`}
        </span>
      </div>

      <p className="rf-ann__ask">
        <b>Which reply is better?</b> {pair.note}{picks[cur] ? '' : ' Tap the reply you would pick.'}
      </p>

      <div className="rf-ann__pair">
        {[pair.a, pair.b].map((id, k) => {
          const chosen = picks[cur] === id
          return (
            <button
              key={id}
              type="button"
              className={cx('rf-ann__card', chosen && 'is-chosen', picks[cur] && !chosen && 'is-other')}
              aria-pressed={chosen}
              aria-label={`Reply ${k === 0 ? 'one' : 'two'}: ${REPLY[id].about}. Choose it as the better reply.`}
              onClick={() => choose(id)}
            >
              <span className="rf-tag rf-tag--plain">{k === 0 ? 'Reply 1' : 'Reply 2'}</span>
              <ReplyText reply={REPLY[id]} />
              <span className="rf-ann__pick">{chosen ? 'Your pick' : 'This one is better'}</span>
            </button>
          )
        })}
      </div>

      <div className="rf-ann__scores">
        <p className="rf-ann__title">
          What the scorer gives each reply <span>({done} of {PAIRS.length} comparisons learned)</span>
        </p>
        <div
          className="rf-sc"
          role="img"
          aria-label={`Scorer scores: ${ORDER.map((id, i) => `${REPLY[id].name} ${fmt(scores[i], 1)}`).join(', ')}`}
        >
          {ORDER.map((id, i) => {
            const s = scores[i]
            const zero = ((0 - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 100
            const end = ((s - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 100
            return (
              <div key={id} className={cx('rf-sc__row', id === topId && 'is-top')}>
                <span className="rf-sc__name">
                  {REPLY[id].name}
                  {done > 0 ? (
                    <small className={cx(!compared.has(id) && 'is-new')}>
                      {compared.has(id) ? 'compared' : 'never compared'}
                    </small>
                  ) : null}
                </span>
                <span className="rf-sc__track">
                  <span className="rf-sc__zero" style={{ left: `${zero}%` }} />
                  <span
                    className="rf-sc__bar"
                    style={{
                      left: `${Math.min(zero, end)}%`,
                      width: `${Math.abs(end - zero)}%`,
                      background: s < 0 ? palette.warn : palette.accent,
                    }}
                  />
                </span>
                <span className="rf-sc__num">{fmt(s, 1)}</span>
              </div>
            )
          })}
        </div>
        <p className={cx('rf-ann__insight', done === 0 && 'is-prompt')} aria-live="polite">
          {done === 0
            ? 'Nothing learned yet, so every reply scores 0. Choose a reply above and watch these bars move.'
            : topNever && topId === 'H'
              ? 'The highest score goes to Gushing, a reply you never compared. It has everything the winning replies had, and it is longer than any reply the scorer has seen.'
              : 'Replies you never compared still get a score: the scorer judges them by what they contain.'}
        </p>
        <details className="rf-ann__learned">
          <summary>What did it learn to like?</summary>
          <div className="rf-ann__weights">
            {FEATURE_NAMES.map((n, i) => (
              <span key={n} className="rf-ann__w">
                <span>{n}</span>
                <b className={w[i] < -0.05 ? 'is-neg' : undefined}>
                  {w[i] > 0.05 ? '+' : ''}
                  {fmt(w[i], 1)}
                </b>
              </span>
            ))}
          </div>
        </details>
        {done > 0 ? (
          <button
            type="button"
            className="sb-btn sb-btn--quiet rf-ann__reset"
            onClick={() => {
              setPicks(PAIRS.map(() => null))
              setViewing(null)
            }}
          >
            Start again
          </button>
        ) : null}
      </div>
    </div>
  )
}

/** The chance that reply A beats reply B: the sigmoid of the gap between their scores. */
export function ChanceOfWinning({ a0 = 2, b0 = 0.5 }: { a0?: number; b0?: number }) {
  const [a, setA] = useState(a0)
  const [b, setB] = useState(b0)
  const gap = a - b
  const p = sigmoid(gap)
  const loss = -Math.log(p)
  const xs: number[] = []
  const ys: number[] = []
  for (let g = -6; g <= 6.001; g += 0.25) {
    xs.push(g)
    ys.push(sigmoid(g))
  }
  const gx = Math.max(-6, Math.min(6, gap))
  return (
    <div className="rf rf-chance">
      <div className="rf-chance__sliders">
        <Slider label="Score of reply A" value={a} min={-5} max={15} step={0.5} onChange={setA} format={(v) => fmt(v, 1)} />
        <Slider label="Score of reply B" value={b} min={-5} max={15} step={0.5} onChange={setB} format={(v) => fmt(v, 1)} />
        <button
          type="button"
          className="sb-btn sb-btn--quiet"
          onClick={() => {
            setA((v) => Math.min(15, v + 10))
            setB((v) => Math.min(15, v + 10))
          }}
          disabled={a > 5 || b > 5}
        >
          Add 10 to both scores
        </button>
      </div>
      <div className="rf-chance__read">
        <div className="rf-stat">
          <span className="rf-stat__n">{fmt(gap, 1)}</span>
          <span className="rf-stat__l">Gap, A minus B</span>
        </div>
        <div className="rf-stat rf-stat--key">
          <span className="rf-stat__n">{Math.round(p * 100)}%</span>
          <span className="rf-stat__l">Chance a person prefers A</span>
        </div>
        <div className="rf-stat">
          <span className="rf-stat__n">{fmt(loss, 2)}</span>
          <span className="rf-stat__l">Loss if people did prefer A</span>
        </div>
      </div>
      <LineChart
        label={`The chance that A is preferred, as a function of the gap in scores. At a gap of ${fmt(gap, 1)} it is ${Math.round(p * 100)} percent.`}
        series={[{ xs, ys, color: palette.accent }]}
        x={[-6, 6]}
        y={[0, 1]}
        marker={gx}
        height={150}
        xLabel="Gap: score of A minus score of B"
        xTicks={[-6, -3, 0, 3, 6].map((v) => ({ v, text: String(v) }))}
        yTicks={[0, 0.5, 1].map((v) => ({ v, text: `${v * 100}%` }))}
      />
    </div>
  )
}
