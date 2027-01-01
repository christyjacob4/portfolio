'use client'

import React, { useState } from 'react'
import { inline } from '../util'
import { QuestionFrame, useTutor, type BaseQuestionProps } from './Frame'

export type EstimateProps = BaseQuestionProps & {
  min: number
  max: number
  step?: number
  /** The true value. */
  answer: number
  /** How far off still counts as right, in the same units. */
  tolerance: number
  /** Where the handle starts. Defaults to the middle. */
  initial?: number
  /** How to print a value. 'percent' prints 0.25 as 25%. */
  format?: 'percent' | 'number'
  /** Words under the two ends of the track. */
  minLabel?: React.ReactNode
  maxLabel?: React.ReactNode
  /** What the value is, for screen readers ("share of animal left"). */
  valueLabel: string
  /** Narrower question when the guess is too high / too low. */
  tooHigh?: React.ReactNode
  tooLow?: React.ReactNode
  /** Draw the guess as a bar (good for shares) rather than a handle on a line. */
  bar?: boolean
}

function fmt(v: number, f: EstimateProps['format']) {
  if (f === 'percent') return `${Math.round(v * 100)}%`
  return Number.isInteger(v) ? String(v) : v.toFixed(2)
}

/** Drag to a guessed value, then lock it in. The figure can play the real outcome with useResolved(id). */
export function Estimate(props: EstimateProps) {
  const {
    min,
    max,
    step = (max - min) / 100,
    answer,
    tolerance,
    format = 'number',
    kind = 'predict',
    valueLabel,
  } = props
  const tutor = useTutor(props)
  const { status, attempts } = tutor
  const resolved = status === 'right' || status === 'shown'
  const [value, setValue] = useState(props.initial ?? (min + max) / 2)
  const pct = (v: number) => ((v - min) / (max - min)) * 100

  const last = attempts[attempts.length - 1]
  const lastGuess = typeof last?.v === 'number' ? (last.v as number) : null

  function lock() {
    const ok = Math.abs(value - answer) <= tolerance
    const hasNarrower = value > answer ? !!props.tooHigh : !!props.tooLow
    tutor.submit(ok, value, hasNarrower)
  }

  const narrower =
    status === 'retry' && lastGuess !== null
      ? lastGuess > answer
        ? props.tooHigh
        : props.tooLow
      : null

  return (
    <QuestionFrame
      tutor={tutor}
      kind={kind}
      prompt={props.prompt}
      narrower={narrower}
      answer={
        <>
          <span className="sb-q__answer-label">Answer:</span> about {fmt(answer, format)}.
        </>
      }
      feedback={
        lastGuess !== null ? (
          <>
            You guessed {fmt(lastGuess, format)}; the answer is about {fmt(answer, format)}.
          </>
        ) : null
      }
      explain={props.children}
    >
      <div className="sb-estimate" data-bar={props.bar ? '' : undefined}>
        <div className="sb-estimate__readout" aria-hidden="true">
          <span className="sb-estimate__value">{fmt(resolved && lastGuess !== null ? lastGuess : value, format)}</span>
          <span className="sb-estimate__what">{resolved ? 'your guess' : 'your guess so far'}</span>
        </div>
        <div className="sb-estimate__track">
          {props.bar ? (
            <div className="sb-estimate__fill" style={{ width: `${pct(resolved && lastGuess !== null ? lastGuess : value)}%` }} />
          ) : null}
          {resolved ? (
            <div
              className="sb-estimate__truth"
              style={{ left: `${pct(answer)}%` }}
              aria-hidden="true"
            >
              <span>answer</span>
            </div>
          ) : null}
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={resolved && lastGuess !== null ? lastGuess : value}
            disabled={resolved}
            aria-label={valueLabel}
            aria-valuetext={fmt(value, format)}
            onChange={(e) => setValue(Number(e.target.value))}
          />
        </div>
        <div className="sb-estimate__ends" aria-hidden="true">
          <span>{inline(props.minLabel ?? fmt(min, format))}</span>
          <span>{inline(props.maxLabel ?? fmt(max, format))}</span>
        </div>
        {!resolved ? (
          <div className="sb-q__actions">
            <button type="button" className="sb-btn" onClick={lock}>
              {status === 'retry' ? 'Lock in the new guess' : 'Lock in my guess'}
            </button>
          </div>
        ) : null}
      </div>
    </QuestionFrame>
  )
}
