'use client'

import React, { useId, useState } from 'react'
import { QuestionFrame, useTutor, type BaseQuestionProps } from './Frame'

export type NumberAnswerProps = BaseQuestionProps & {
  answer: number
  /** How far off still counts as right. Default 0 (exact). */
  tolerance?: number
  /** Printed after the box ("dimensions", "passes"). */
  unit?: string
  /** Label for the box, read by screen readers and shown before it. */
  label?: string
  /**
   * Narrower questions for specific wrong answers people give, keyed by the
   * value as typed (e.g. { "4": "That is animal's score. Which key goes with street?" }).
   */
  hints?: Record<string, React.ReactNode>
  /** Narrower question for any other wrong answer. */
  narrower?: React.ReactNode
}

function parse(s: string): number | null {
  const t = s.trim().replace(',', '.').replace(/[^0-9.\-eE+]/g, '')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** Type a number and check it. */
export function NumberAnswer(props: NumberAnswerProps) {
  const { answer, tolerance = 0, unit, kind = 'try', hints = {} } = props
  const tutor = useTutor(props)
  const { status, attempts } = tutor
  const resolved = status === 'right' || status === 'shown'
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const inputId = useId()

  const lastWrong = [...attempts].reverse().find((a) => !a.ok)
  function narrowerFor(v: unknown): React.ReactNode {
    const key = String(v)
    return hints[key] ?? props.narrower ?? null
  }

  function check(e: React.FormEvent) {
    e.preventDefault()
    const n = parse(text)
    if (n === null) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    const ok = Math.abs(n - answer) <= tolerance
    tutor.submit(ok, n, !!narrowerFor(n))
    if (!ok) setText('')
  }

  const shown = resolved
    ? String(attempts.find((a) => a.ok)?.v ?? answer)
    : text

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={props.prompt}
      narrower={status === 'retry' && lastWrong ? narrowerFor(lastWrong.v) : null}
      answer={
        <>
          <span className="sb-q__answer-label">Answer:</span> {answer}
          {unit ? ` ${unit}` : ''}.
        </>
      }
      feedback={
        status === 'shown' && lastWrong ? <>You had {String(lastWrong.v)}.</> : null
      }
      explain={props.children}
    >
      <form className="sb-number" onSubmit={check}>
        <label htmlFor={inputId} className="sb-number__label">
          {props.label ?? 'Your answer'}
        </label>
        <div className="sb-number__row">
          <input
            id={inputId}
            className="sb-number__input"
            inputMode="decimal"
            autoComplete="off"
            value={shown}
            disabled={resolved}
            aria-invalid={invalid || undefined}
            onChange={(e) => setText(e.target.value)}
          />
          {unit ? <span className="sb-number__unit">{unit}</span> : null}
          {!resolved ? (
            <button type="submit" className="sb-btn" disabled={!text.trim()}>
              Check
            </button>
          ) : null}
        </div>
        {invalid ? <p className="sb-q__hint">Type a number, like 2 or 0.5.</p> : null}
      </form>
    </QuestionFrame>
  )
}
