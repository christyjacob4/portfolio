'use client'

// The shared frame and tutor flow behind every question kind.
//
// Flow (METHOD.md): the reader commits to an answer. Right: say why. Wrong the
// first time: ask a narrower question written for that wrong idea, and let
// them try again. Wrong again: show the answer and say the idea comes back.
// "Just tell me" is always there and never blocks scrolling. It is a native
// <details>, so it works before JavaScript loads and the answer text is in
// the HTML.

import React, { useEffect, useId, useRef, useState } from 'react'
import type { Role } from '@/lib/story/levels'
import { useQuestion, useStory } from '../store'
import { cx, inline } from '../util'
import { defaultRole, useQuestionSlot, type QuestionSlot } from './context'

export type QuestionKind =
  | 'predict'
  | 'explain'
  | 'flaw'
  | 'apply'
  | 'connect'
  | 'sure'
  | 'try'
  | 'edge'
  | 'teach'

export const KIND_LABEL: Record<QuestionKind, string> = {
  predict: 'Predict',
  explain: 'Why?',
  flaw: 'Find the flaw',
  apply: 'Apply it',
  connect: 'Connect',
  sure: 'Are you sure?',
  try: 'Your turn',
  edge: 'An edge case',
  teach: 'Explain it',
}

/** Props every question kind accepts. */
export type BaseQuestionProps = {
  /** Unique within the post. Used as the storage key, so do not rename after publishing. */
  id: string
  /** The skill this question tests (a skill id from the post's story config). */
  skill?: string
  /** Several skills, for a question that needs more than one. */
  skills?: string[]
  /** What the question counts towards. Defaults to 'act' ('diagnostic' / 'final' inside those groups). */
  role?: Role
  /** The question kind; sets the small label above the prompt. */
  kind?: QuestionKind
  /** The question. A string may use *em*, **strong** and `code`. */
  prompt: React.ReactNode
  /** Diagnostic only: act ids to fold to their recap when answered right. */
  folds?: string[]
  /** The explanation, shown once the question is settled (MDX children). */
  children?: React.ReactNode
}

export type TutorStatus = 'open' | 'retry' | 'right' | 'shown'

export function useTutor(props: BaseQuestionProps) {
  const slot = useQuestionSlot()
  const role = defaultRole(slot, props.role)
  const skills = props.skills ?? (props.skill ? [props.skill] : [])
  const q = useQuestion({ id: props.id, role, skills, folds: props.folds })
  const rec = q.rec
  const attempts = rec?.attempts ?? []

  let status: TutorStatus = 'open'
  if (attempts.some((a) => a.ok)) status = 'right'
  else if (rec?.revealAfter != null) status = 'shown'
  else if (attempts.length === 1) status = 'retry'
  else if (attempts.length >= 2) status = 'shown'

  const diagnostic = slot?.group === 'diagnostic'

  /**
   * Record an answer and move the flow on. Pass hasNarrower=false when there
   * is no narrower question for this wrong answer: the answer is then shown
   * straight away.
   */
  function submit(ok: boolean, v?: unknown, hasNarrower = true) {
    if (status === 'right' || status === 'shown') return
    q.attempt(ok, v)
    if (diagnostic) {
      slot?.onAnswered?.()
      return
    }
    if (!ok) {
      if (attempts.length === 0 && hasNarrower) q.hint()
      else q.reveal()
    }
  }

  return { ...q, role, skills, status, submit, slot, diagnostic, attempts }
}

type FrameProps = {
  tutor: ReturnType<typeof useTutor>
  kind?: QuestionKind
  prompt: React.ReactNode
  /** A quoted claim, for "find the flaw" and "are you sure?" questions. */
  claim?: React.ReactNode
  /** The input: options, slider, figure... */
  children: React.ReactNode
  /** The narrower question for the reader's wrong answer (status 'retry'). */
  narrower?: React.ReactNode
  /** One line naming the answer, shown when settled and inside "Just tell me". */
  answer: React.ReactNode
  /** Extra feedback on the reader's answer when settled (e.g. "You guessed 40%"). */
  feedback?: React.ReactNode
  /** The author's explanation. */
  explain?: React.ReactNode
  /** Width class for questions that hold a figure. */
  wide?: boolean
}

export function QuestionFrame({
  tutor,
  kind,
  prompt,
  claim,
  children,
  narrower,
  answer,
  feedback,
  explain,
  wide,
}: FrameProps) {
  const promptId = useId()
  const { status, slot, diagnostic } = tutor
  const resolved = status === 'right' || status === 'shown'
  // null until the reader opens or closes it themselves; until then it follows the question.
  const [userOpen, setUserOpen] = useState<boolean | null>(null)
  const open = userOpen ?? resolved
  const { config, hydrated } = useStory()
  const sectionRef = useRef<HTMLElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const promptRef = useRef<HTMLDivElement>(null)
  const prevStatus = useRef(status)

  // Keep keyboard users in place. Answering disables the pressed button (or
  // hides a diagnostic question), which would drop focus to the page; move it
  // to the feedback instead, or to the next diagnostic question.
  useEffect(() => {
    const before = prevStatus.current
    prevStatus.current = status
    if (before === status || diagnostic) return
    const active = document.activeElement
    const wasHere = !!active && (active === document.body || !!sectionRef.current?.contains(active))
    if (wasHere && (status === 'retry' || status === 'right' || status === 'shown')) {
      liveRef.current?.focus({ preventScroll: true })
    }
  }, [status, diagnostic])
  const isCurrent = !!slot?.current
  const slotIndex = slot?.index ?? 0
  useEffect(() => {
    if (!diagnostic || !isCurrent || slotIndex === 0) return
    const active = document.activeElement
    if (active === document.body || active?.closest('.sb-diag')) {
      promptRef.current?.focus({ preventScroll: true })
    }
  }, [diagnostic, isCurrent, slotIndex])

  if (diagnostic) {
    return (
      <section
        className="sb-q sb-q--diag"
        aria-labelledby={promptId}
        hidden={!slot?.current}
        data-kind={kind}
      >
        <div className="sb-q__prompt" id={promptId} ref={promptRef} tabIndex={-1}>
          {inline(prompt)}
        </div>
        {claim ? <blockquote className="sb-q__claim">{inline(claim)}</blockquote> : null}
        <div className="sb-q__body">{children}</div>
      </section>
    )
  }

  const label = slot?.group === 'check' ? `${slot.index + 1} of ${slot.total}` : kind ? KIND_LABEL[kind] : 'Question'

  // A missed callback or final question links back to the act that taught it.
  const later = tutor.role === 'callback' || tutor.role === 'final'
  const backTo =
    later && tutor.outcome.missed && resolved
      ? config.skills.find((s) => tutor.skills.includes(s.id))
      : undefined

  return (
    <section
      ref={sectionRef}
      className={cx('sb-q', wide && 'sb-q--wide')}
      aria-labelledby={promptId}
      data-kind={kind}
      data-status={hydrated ? status : 'open'}
    >
      <div className="sb-q__kind">{label}</div>
      <div className="sb-q__prompt" id={promptId}>
        {inline(prompt)}
      </div>
      {claim ? <blockquote className="sb-q__claim">{inline(claim)}</blockquote> : null}
      <div className="sb-q__body">{children}</div>

      <div className="sb-q__live" aria-live="polite" ref={liveRef} tabIndex={-1}>
        {status === 'retry' && narrower ? (
          <div className="sb-q__narrower">
            <span className="sb-q__narrower-label">Not that one. Try this first</span>
            <div>{inline(narrower)}</div>
          </div>
        ) : null}
        {resolved ? (
          <p className="sb-q__verdict">
            {status === 'right' ? (
              <>
                <span className="sb-mark sb-mark--right" aria-hidden="true" />
                <strong>Right.</strong> {feedback}
              </>
            ) : tutor.attempts.length > 0 ? (
              <>
                <span className="sb-mark sb-mark--shown" aria-hidden="true" />
                <strong>Here is the answer.</strong> {feedback} This idea comes back later, from
                another side.
              </>
            ) : (
              <>
                <span className="sb-mark sb-mark--shown" aria-hidden="true" />
                <strong>Here is the answer.</strong>
              </>
            )}
          </p>
        ) : null}
      </div>

      <details
        className="sb-q__answer"
        open={open}
        onToggle={(e) => {
          const el = e.currentTarget
          if (el.open !== open) setUserOpen(el.open)
          if (el.open && !resolved) tutor.reveal()
        }}
      >
        <summary className="sb-q__tell">Just tell me</summary>
        <div className="sb-q__explain">
          <p className="sb-q__answer-line">{answer}</p>
          {explain}
        </div>
      </details>

      {backTo ? (
        <p className="sb-q__back">
          This was in <a href={`#${backTo.act}`}>{backTo.title}</a>. The map has lowered that
          skill a level; the act is worth another look.
        </p>
      ) : null}
    </section>
  )
}

/** Shared diagnostic-slot type re-export for kinds that need it. */
export type { QuestionSlot }
