'use client'

import React, { useEffect, useRef, useState } from 'react'
import { DEFAULT_TARGET } from '@/lib/story/levels'
import { LevelMeter } from './SkillMap'
import { useLevels, usePlacement, useStory } from './store'

/** How long the reader must spend in an act, in total, before reaching its end counts as reading it. */
const READ_MS = 15000

/**
 * One act: teaches one skill. Tracks reading (time spent in it, then reaching
 * its end), folds to its recap when the diagnostic says the reader holds the
 * skill, and tells the rail which act is on screen.
 */
export function Act({
  id,
  n,
  title,
  skill,
  recap,
  children,
}: {
  /** Anchor id; must match the skill's `act` in the story config. */
  id: string
  /** Act number, shown above the title. */
  n: number
  title: string
  /** The skill id this act teaches. */
  skill: string
  /** One or two sentences shown instead of the act when it is folded. */
  recap?: string
  children: React.ReactNode
}) {
  const { config, update, progress, setActiveAct, hydrated } = useStory()
  const lv = useLevels()
  const pl = usePlacement()
  const sectionRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const skillDef = config.skills.find((s) => s.id === skill)
  const folded = hydrated && pl.folded.includes(id) && !expanded && !!recap
  const alreadyRead = !!progress.read[id]

  // Folding uses hidden="until-found" so the browser's find-in-page still
  // reaches folded text (and opens the act). React has no prop for it, so it
  // is set directly.
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    if (!folded) {
      el.removeAttribute('hidden')
      return
    }
    el.setAttribute('hidden', 'until-found')
    const open = () => setExpanded(true)
    el.addEventListener('beforematch', open)
    return () => el.removeEventListener('beforematch', open)
  }, [folded])

  // Scroll-spy and reading time: while the act crosses the middle of the
  // viewport it is "on screen"; time accumulates; reaching the end after
  // enough time marks it read.
  useEffect(() => {
    const section = sectionRef.current
    const end = endRef.current
    if (!section || !end) return
    let since: number | null = null
    let total = 0
    let endSeen = false
    const tryMark = () => {
      const t = total + (since ? performance.now() - since : 0)
      if (endSeen && t >= READ_MS && !alreadyRead) {
        update((p) => (p.read[id] ? p : { ...p, read: { ...p.read, [id]: Date.now() } }))
      }
    }
    const mid = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          since = performance.now()
          setActiveAct(id)
        } else if (since) {
          total += performance.now() - since
          since = null
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    const endObs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        endSeen = true
        tryMark()
      }
    })
    mid.observe(section)
    endObs.observe(end)
    const timer = window.setInterval(tryMark, 4000)
    return () => {
      mid.disconnect()
      endObs.disconnect()
      window.clearInterval(timer)
    }
  }, [id, alreadyRead, update, setActiveAct])

  return (
    <section id={id} ref={sectionRef} className="sb-act" aria-labelledby={`${id}-title`}>
      <header className="sb-act__head">
        <p className="sb-act__kicker">Act {n}</p>
        <h2 id={`${id}-title`} className="sb-act__title">
          {title}
        </h2>
        {skillDef ? (
          <p className="sb-act__can">
            <span>After this you can {lowerFirst(skillDef.can)}.</span>
            <LevelMeter level={lv[skill] ?? 0} target={config.target ?? DEFAULT_TARGET} size="sm" />
          </p>
        ) : null}
      </header>
      {folded ? (
        <div className="sb-act__recap">
          <p className="sb-act__recap-label">Recap</p>
          <p>{recap}</p>
          <button type="button" className="sb-btn sb-btn--quiet" onClick={() => setExpanded(true)}>
            Read the whole act
          </button>
        </div>
      ) : null}
      <div ref={bodyRef} className="sb-act__body">
        {children}
      </div>
      <div ref={endRef} className="sb-act__end" aria-hidden="true" />
    </section>
  )
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1)
}
