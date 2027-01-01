'use client'

import React, { useState } from 'react'
import { PickProvider, type PickApi } from './context'
import { QuestionFrame, useTutor, type BaseQuestionProps } from './Frame'
import { inline } from '../util'

export type PickProps = BaseQuestionProps & {
  /**
   * The figure to click in. It must render its targets with usePick() (see
   * AUTHORING.md); each target has a string value.
   */
  figure: React.ReactNode
  /** The right value, or the right values with `multi`. */
  answer: string | string[]
  /** Several targets are right; the reader selects them all and presses Check. */
  multi?: boolean
  /** The answer in words, for "Just tell me" and screen readers ("the word *animal*"). */
  answerText: React.ReactNode
  /** Narrower questions for specific wrong picks, keyed by target value. */
  narrowers?: Record<string, React.ReactNode>
  /** Narrower question for any other wrong pick. */
  narrower?: React.ReactNode
  /** Instruction under the figure ("Click a word"). */
  hint?: string
}

/** Click the place in the figure where it happens. */
export function Pick(props: PickProps) {
  const { multi = false, kind = 'predict', narrowers = {} } = props
  const answer = Array.isArray(props.answer) ? props.answer : [props.answer]
  const tutor = useTutor(props)
  const { status, attempts } = tutor
  const resolved = status === 'right' || status === 'shown'
  const [selected, setSelected] = useState<string[]>([])

  const wrong = attempts
    .filter((a) => !a.ok)
    .flatMap((a) => (Array.isArray(a.v) ? (a.v as string[]) : [a.v as string]))
    .filter((v) => !answer.includes(v))

  const sameSet = (a: string[], b: string[]) =>
    a.length === b.length && a.every((x) => b.includes(x))

  function narrowerFor(v: string | string[]) {
    const vals = Array.isArray(v) ? v : [v]
    for (const x of vals) if (narrowers[x]) return narrowers[x]
    return props.narrower ?? null
  }

  const api: PickApi = {
    selected: resolved ? answer : selected,
    multi,
    resolved,
    answer,
    wrong: resolved ? [] : wrong,
    pick(value) {
      if (resolved) return
      if (multi) {
        setSelected((s) => (s.includes(value) ? s.filter((x) => x !== value) : [...s, value]))
        return
      }
      setSelected([value])
      tutor.submit(answer.includes(value), value, !!narrowerFor(value))
    },
  }

  function check() {
    const ok = sameSet(selected, answer)
    tutor.submit(ok, selected, !!narrowerFor(selected.filter((s) => !answer.includes(s))))
    if (!ok) setSelected([])
  }

  const lastWrong = [...attempts].reverse().find((a) => !a.ok)
  const narrower =
    status === 'retry' && lastWrong
      ? narrowerFor(
          Array.isArray(lastWrong.v)
            ? (lastWrong.v as string[]).filter((s) => !answer.includes(s))
            : (lastWrong.v as string),
        )
      : null

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={props.prompt}
      narrower={narrower}
      answer={
        <>
          <span className="sb-q__answer-label">Answer:</span> {inline(props.answerText)}
        </>
      }
      explain={props.children}
      wide
    >
      <PickProvider api={api}>
        <div className="sb-pick">{props.figure}</div>
      </PickProvider>
      {props.hint && !resolved ? <p className="sb-q__hint">{props.hint}</p> : null}
      {multi && !resolved ? (
        <div className="sb-q__actions">
          <button type="button" className="sb-btn" onClick={check} disabled={!selected.length}>
            Check
          </button>
          <span className="sb-q__hint">
            {selected.length} selected
          </span>
        </div>
      ) : null}
    </QuestionFrame>
  )
}
