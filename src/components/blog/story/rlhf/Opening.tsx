'use client'

// The opening figure (three ways to carry on one prompt), and the post's map:
// the three stages of the recipe, lit as the acts reach them.

import React from 'react'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { PROMPT } from './example'

const CONTINUATIONS = [
  {
    key: 'A',
    kind: 'Code',
    odds: 0.31,
    lines: [
      { text: 'def sort_list(items):', code: true },
      { text: '    return sorted(items)', code: true },
    ],
  },
  {
    key: 'B',
    kind: 'An essay',
    odds: 0.38,
    lines: [
      {
        text: 'Sorting is the process of arranging items in a defined order. It is one of the most studied problems in computer science…',
        code: false,
      },
    ],
  },
  {
    key: 'C',
    kind: 'More prompts',
    odds: 0.31,
    lines: [
      { text: 'Write a Python function that reverses a string.', code: false },
      { text: 'Write a Python function that sums a list.', code: false },
      { text: 'Write a Python function that…', code: false },
    ],
  },
]

/**
 * One prompt and three ways a raw model could carry on. With `odds`, each gets a
 * bar for how likely it is as text (hidden until the question `hideUntil` is answered).
 */
export function Continuations({ odds = false, hideUntil }: { odds?: boolean; hideUntil?: string }) {
  const resolved = useResolved(hideUntil ?? '__none')
  const showOdds = odds && (!hideUntil || resolved)
  return (
    <div className="rf rf-cont">
      <div className="rf-cont__prompt">
        <span className="rf-tag">Prompt</span>
        <p>{PROMPT}</p>
      </div>
      <div className="rf-cont__list">
        {CONTINUATIONS.map((c) => (
          <div key={c.key} className="rf-cont__item">
            <div className="rf-cont__head">
              <span className="rf-tag rf-tag--plain">
                {c.key} · {c.kind}
              </span>
              {odds ? (
                <span className="rf-cont__odds" aria-hidden={!showOdds}>
                  <span className="rf-cont__track">
                    <span className="rf-cont__fill" style={{ width: showOdds ? `${c.odds * 100}%` : 0 }} />
                  </span>
                  <span className="rf-cont__pct">{showOdds ? `${Math.round(c.odds * 100)}%` : '?'}</span>
                </span>
              ) : null}
            </div>
            <div className="rf-cont__text">
              {c.lines.map((l, i) =>
                l.code ? (
                  <span key={i} className="rf-reply__code">
                    {l.text}
                  </span>
                ) : (
                  <p key={i}>{l.text}</p>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      {odds ? (
        <p className="rf-cont__note">
          {showOdds
            ? 'Bar: how likely each one is as ordinary text. Nothing here says which one you wanted.'
            : 'The bars appear when you have answered.'}
        </p>
      ) : null}
    </div>
  )
}

const STAGES = [
  {
    n: 1,
    name: 'Show it good answers',
    learns: 'Learning by copying',
    how: 'People write the reply they would like. The model is trained to write the same text.',
    act: 'Act 2',
    needs: 'From people: replies they write themselves.',
  },
  {
    n: 2,
    name: 'Rank two replies',
    learns: 'Learning a score from comparisons',
    how: 'People say which of two replies is better. A second model learns to give a score that agrees.',
    act: 'Act 3',
    needs: 'From people: a choice between two replies, again and again.',
  },
  {
    n: 3,
    name: 'Push up the score',
    learns: 'Learning by trial and score',
    how: 'The model writes replies, the scorer rates them, and the model moves towards the high scores, on a leash.',
    act: 'Acts 4 and 5',
    needs: 'From people: nothing new. The score does the judging.',
  },
]

/** The three stages as a map. `at` lights one stage (1 to 3); 0 lights none. */
export function StagesMap({ at = 0 }: { at?: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="rf rf-map" aria-label="The three stages of the recipe">
      {STAGES.map((s) => (
        <li key={s.n} className={cx('rf-map__stage', at === s.n && 'is-on', at !== 0 && at !== s.n && 'is-off')}>
          <span className="rf-map__n">{s.n}</span>
          <p className="rf-map__name">{s.name}</p>
          <p className="rf-map__learns">{s.learns}</p>
          <p className="rf-map__how">{s.how}</p>
          <p className="rf-map__needs">{s.needs}</p>
          <p className="rf-map__act">{s.act}</p>
        </li>
      ))}
    </ol>
  )
}

/** A one-line version of the map for the start of an act. */
export function StageStrip({ at }: { at: 1 | 2 | 3 }) {
  return (
    <p className="rf rf-strip" aria-label={`You are at stage ${at} of 3`}>
      {STAGES.map((s) => (
        <span key={s.n} className={cx('rf-strip__item', at === s.n && 'is-on')}>
          <span className="rf-strip__n">{s.n}</span>
          {s.name}
        </span>
      ))}
    </p>
  )
}
