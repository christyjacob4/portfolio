'use client'

// <Diagnostic> ("Where are you starting?") and <CheckYourself> (the final check).
// Both take question components as children and give each one its number and role.

import React from 'react'
import { outcome } from '@/lib/story/levels'
import { QuestionSlotProvider } from './questions/context'
import { MapLegend, SkillMap } from './SkillMap'
import { usePlacement, useStory } from './store'
import { weakest } from '@/lib/story/levels'

function questionChildren(children: React.ReactNode) {
  return React.Children.toArray(children).filter(
    (c): c is React.ReactElement<{ id?: string }> =>
      React.isValidElement(c) && typeof (c.props as { id?: unknown }).id === 'string',
  )
}

/**
 * "Where are you starting?" Three or four questions, one visible at a time,
 * no explanations between them. Then the skill map with a suggested start.
 */
export function Diagnostic({
  children,
  title = 'Where are you starting?',
  intro = 'Answer a few quick questions and the post adapts: acts you already know fold to a short recap. Nothing is marked, and you can skip.',
}: {
  children: React.ReactNode
  title?: string
  intro?: string
}) {
  const { progress, update, config, hydrated } = useStory()
  const pl = usePlacement()
  const qs = questionChildren(children)
  const total = qs.length
  const ids = qs.map((q) => q.props.id as string)
  const answered = ids.filter((id) => (progress.q[id]?.attempts.length ?? 0) > 0)
  const current = ids.findIndex((id) => !(progress.q[id]?.attempts.length ?? 0))
  const done = pl.done

  function finish(skipped: boolean) {
    update((p) => ({ ...p, diagnostic: { done: true, skipped, total } }))
  }
  function restart() {
    update((p) => {
      const q = { ...p.q }
      for (const id of ids) delete q[id]
      return { ...p, q, diagnostic: null }
    })
  }

  const suggested = config.skills.find((s) => s.act === pl.suggest)
  const firstAct = config.skills[0]?.act

  return (
    <section className="sb-diag" aria-labelledby="sb-diag-title" data-done={done ? '' : undefined}>
      <header className="sb-diag__head">
        <h2 id="sb-diag-title" className="sb-diag__title">
          {title}
        </h2>
        {!done ? (
          <>
            <p className="sb-diag__intro">{intro}</p>
            <div className="sb-diag__progress" aria-hidden={!hydrated}>
              <span>
                Question {Math.min((current < 0 ? total : current) + 1, total)} of {total}
              </span>
              <span className="sb-diag__dots" aria-hidden="true">
                {ids.map((id, i) => (
                  <span key={id} className={i < answered.length ? 'is-on' : ''} />
                ))}
              </span>
            </div>
          </>
        ) : null}
      </header>

      {!done ? (
        <>
          {qs.map((q, i) => (
            <QuestionSlotProvider
              key={ids[i]}
              slot={{
                group: 'diagnostic',
                index: i,
                total,
                current: i === (current < 0 ? total - 1 : current),
                onAnswered: () => {
                  if (i === total - 1) finish(false)
                },
              }}
            >
              {q}
            </QuestionSlotProvider>
          ))}
          <p className="sb-diag__skip">
            <button type="button" className="sb-link-btn" onClick={() => finish(true)}>
              Skip the questions
            </button>{' '}
            and read from <a href={`#${firstAct}`}>the beginning</a>.
          </p>
        </>
      ) : (
        <div className="sb-diag__result" aria-live="polite">
          {pl.skipped ? (
            <p className="sb-diag__advice">
              You skipped the questions, so every act is open. Start at{' '}
              <a href={`#${firstAct}`}>{config.skills[0]?.title}</a>.
            </p>
          ) : (
            <p className="sb-diag__advice">
              {pl.note ? `${pl.note} ` : null}
              {pl.folded.length > 0
                ? `${pl.folded.length === 1 ? 'One act is' : `${pl.folded.length} acts are`} folded to a short recap, since you seem to know ${pl.folded.length === 1 ? 'it' : 'them'}; open any of them with a click. `
                : 'Every act is open. '}
              {suggested ? (
                <>
                  Suggested start: <a href={`#${suggested.act}`}>{suggested.title}</a>. Or keep
                  reading from here; the advice is only advice.
                </>
              ) : null}
            </p>
          )}
          <SkillMap />
          <MapLegend />
          <p className="sb-diag__again">
            <button type="button" className="sb-link-btn" onClick={restart}>
              Answer the questions again
            </button>
          </p>
        </div>
      )}
    </section>
  )
}

/**
 * "Check yourself": one question per skill in mixed order, plus one that needs
 * several skills. Ends with the final map and links to the weakest acts.
 */
export function CheckYourself({ children }: { children: React.ReactNode }) {
  const { config, progress } = useStory()
  const qs = questionChildren(children)
  const total = qs.length
  const items = React.Children.map(children, (c) => {
    if (!React.isValidElement(c) || typeof (c.props as { id?: unknown }).id !== 'string') return c
    const index = qs.indexOf(c as React.ReactElement<{ id?: string }>)
    return (
      <QuestionSlotProvider slot={{ group: 'check', index: index < 0 ? qs.findIndex((q) => q.props.id === (c.props as { id: string }).id) : index, total }}>
        {c}
      </QuestionSlotProvider>
    )
  })
  const ids = qs.map((q) => q.props.id as string)
  const settled = ids.filter((id) => outcome(progress.q[id]).resolved).length
  const weak = weakest(config, progress, 3)

  return (
    <div className="sb-check">
      {items}
      <section className="sb-check__end" aria-labelledby="sb-check-end">
        <h3 id="sb-check-end" className="sb-check__title">
          Your map now
        </h3>
        <p className="sb-check__status">
          {settled < total
            ? `${settled} of ${total} answered. The map updates as you go.`
            : `All ${total} answered.`}
        </p>
        <SkillMap />
        <MapLegend />
        {settled === 0 ? (
          <p className="sb-check__weak">Answer the questions above and this shows where you stand.</p>
        ) : weak.length ? (
          <p className="sb-check__weak">
            Worth another look:{' '}
            {weak.map((s, k) => (
              <React.Fragment key={s.id}>
                {k > 0 ? (k === weak.length - 1 ? ' and ' : ', ') : null}
                <a href={`#${s.act}`}>{s.title}</a>
              </React.Fragment>
            ))}
            .
          </p>
        ) : (
          <p className="sb-check__weak">Every skill is at the level this post aims for.</p>
        )}
      </section>
    </div>
  )
}
