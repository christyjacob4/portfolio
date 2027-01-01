'use client'

import React, { useState } from 'react'
import { cx, inline } from '../util'
import { QuestionFrame, useTutor, type BaseQuestionProps } from './Frame'

export type ChoiceOption = {
  /** What the option says. A string may use *em*, **strong** and `code`. */
  label: React.ReactNode
  /** Mark the right option(s). Exactly one unless `multi`. */
  correct?: boolean
  /**
   * For a wrong option: the narrower question to ask a reader who picks it,
   * written for that specific wrong idea. Not the answer.
   */
  narrower?: React.ReactNode
}

export type ChoiceProps = BaseQuestionProps & {
  choices: ChoiceOption[]
  /** Several options are right; the reader ticks all of them and presses Check. */
  multi?: boolean
  /** A quoted claim, for kind="flaw" and kind="sure". */
  claim?: React.ReactNode
}

const LETTERS = 'ABCDEFGH'

/**
 * Multiple choice: predict, explain why, find the flaw, apply, connect, and
 * "are you sure?". One click commits (single answer); with `multi`, tick and Check.
 */
export function Choice(props: ChoiceProps) {
  const { choices, multi = false, claim, kind = 'predict', prompt, children } = props
  const tutor = useTutor(props)
  const { status, attempts, diagnostic } = tutor
  const resolved = status === 'right' || status === 'shown'
  const [ticked, setTicked] = useState<number[]>([])

  const correctIdx = choices.map((c, i) => (c.correct ? i : -1)).filter((i) => i >= 0)
  const tried = new Set<number>(
    attempts.flatMap((a) => (Array.isArray(a.v) ? (a.v as number[]) : [a.v as number])),
  )
  const lastWrong = [...attempts].reverse().find((a) => !a.ok)

  function choose(i: number) {
    if (resolved) return
    if (multi) {
      setTicked((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]))
      return
    }
    const ok = !!choices[i].correct
    tutor.submit(ok, i, !!choices[i].narrower)
  }

  function check() {
    const set = [...ticked].sort()
    const ok = set.length === correctIdx.length && set.every((v, k) => v === correctIdx[k])
    tutor.submit(ok, set, true)
    if (!ok) setTicked([])
  }

  let narrower: React.ReactNode = null
  if (status === 'retry' && lastWrong) {
    if (multi) {
      narrower = props.choices.find((c) => !c.correct && (lastWrong.v as number[]).includes(choices.indexOf(c)))?.narrower
      narrower ??= 'Look again at each option on its own: is it true for this case?'
    } else {
      narrower = choices[lastWrong.v as number]?.narrower
    }
  }

  const answer = (
    <>
      <span className="sb-q__answer-label">Answer:</span>{' '}
      {correctIdx.map((i, k) => (
        <React.Fragment key={i}>
          {k > 0 ? (k === correctIdx.length - 1 ? ' and ' : ', ') : null}
          {inline(choices[i].label)}
        </React.Fragment>
      ))}
    </>
  )

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={prompt}
      claim={claim}
      narrower={narrower}
      answer={answer}
      explain={children}
    >
      <div className="sb-options" role="group" aria-label="Choices">
        {choices.map((c, i) => {
          const isRight = resolved && !!c.correct
          const isTried = tried.has(i) && !c.correct
          const isTicked = ticked.includes(i)
          const chosenRight = status === 'right' && !!c.correct
          return (
            <button
              key={i}
              type="button"
              className={cx(
                'sb-option',
                multi && 'sb-option--multi',
                isRight && 'is-right',
                chosenRight && 'is-chosen',
                isTried && !diagnostic && 'is-tried',
                isTicked && 'is-ticked',
              )}
              aria-pressed={multi ? isTicked : undefined}
              disabled={resolved || (isTried && !diagnostic)}
              onClick={() => choose(i)}
            >
              <span className="sb-option__key" aria-hidden="true">
                {LETTERS[i]}
              </span>
              <span className="sb-option__label">{inline(c.label)}</span>
              <span className="sb-option__state">
                {isRight ? (
                  <span className="sb-mark sb-mark--right" aria-label="the answer" />
                ) : isTried && !diagnostic ? (
                  <span className="sb-mark sb-mark--wrong" aria-label="not this one" />
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
      {multi && !resolved ? (
        <div className="sb-q__actions">
          <button
            type="button"
            className="sb-btn"
            onClick={check}
            disabled={ticked.length === 0}
          >
            Check
          </button>
          <span className="sb-q__hint">Tick every one that is true.</span>
        </div>
      ) : null}
    </QuestionFrame>
  )
}
