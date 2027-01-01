'use client'

// The article shell for story posts: the progress provider, the map rail on
// wide screens, the map button on narrower ones, and the map panel.

import React, { useEffect, useRef, useState } from 'react'
import type { StoryConfig } from '@/lib/story/levels'
import { DEFAULT_TARGET } from '@/lib/story/levels'
import { Segmented } from './figure'
import { MapLegend, SkillMap } from './SkillMap'
import { StoryProvider, useLevels, useStory } from './store'

export function StoryShell({
  config,
  children,
}: {
  config: StoryConfig
  children: React.ReactNode
}) {
  return (
    <StoryProvider config={config}>
      <ShellInner>{children}</ShellInner>
    </StoryProvider>
  )
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const { hydrated } = useStory()
  return (
    <div className="story-shell" data-js={hydrated ? '' : undefined}>
      {children}
      <Rail />
      <MapButton />
      <MapPanel />
    </div>
  )
}

function useSummary() {
  const { config } = useStory()
  const lv = useLevels()
  const target = config.target ?? DEFAULT_TARGET
  const atTarget = config.skills.filter((s) => lv[s.id] >= target).length
  return { atTarget, total: config.skills.length }
}

function Rail() {
  const { setMapOpen, hydrated } = useStory()
  return (
    <nav className="sb-rail" aria-label="Acts and your progress" data-ready={hydrated ? '' : undefined}>
      <button type="button" className="sb-rail__head" onClick={() => setMapOpen(true)}>
        Your map
      </button>
      <SkillMap variant="rail" />
    </nav>
  )
}

function MapButton() {
  const { setMapOpen, hydrated } = useStory()
  const { atTarget, total } = useSummary()
  // Hidden on the first screen, where it would sit on top of the opening text.
  // On a phone it floats over the article, so it also stays out of the way while
  // the reader scrolls down, and comes back when they scroll up or reach the end.
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const small = window.matchMedia('(max-width: 639.98px)')
    let last = window.scrollY
    let up = false
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) > 6) {
        up = y < last
        last = y
      }
      const past = y > window.innerHeight * 0.9
      const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 240
      setShown(past && (!small.matches || up || atEnd))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <button
      type="button"
      className="sb-mapbtn"
      onClick={() => setMapOpen(true)}
      data-ready={hydrated ? '' : undefined}
      data-shown={shown ? '' : undefined}
      tabIndex={shown ? undefined : -1}
      aria-label={`Your map: ${atTarget} of ${total} skills at the aim`}
    >
      <span className="sb-mapbtn__dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < atTarget ? 'is-on' : ''} />
        ))}
      </span>
      <span>Map</span>
      <span className="sb-mapbtn__count" aria-hidden="true">
        {atTarget}/{total}
      </span>
    </button>
  )
}

/** "Maths and code": as written / show all / hide all. */
export function DepthSwitch() {
  const { progress, update } = useStory()
  const value = progress.depth ?? 'author'
  return (
    <div className="sb-depth">
      <span className="sb-depth__label" id="sb-depth-label">
        Maths and code
      </span>
      <Segmented
        label="Maths and code"
        value={value}
        onChange={(v) =>
          update((p) => ({ ...p, depth: v === 'author' ? null : (v as 'show' | 'hide') }))
        }
        options={[
          { value: 'author', label: 'As written' },
          { value: 'show', label: 'Show all' },
          { value: 'hide', label: 'Hide all' },
        ]}
      />
    </div>
  )
}

function MapPanel() {
  const { mapOpen, setMapOpen, reset, storageOk } = useStory()
  const ref = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (mapOpen && !d.open) d.showModal()
    if (!mapOpen && d.open) d.close()
  }, [mapOpen])

  return (
    <dialog
      ref={ref}
      className="sb-panel"
      aria-labelledby="sb-panel-title"
      onClose={() => {
        setMapOpen(false)
        setConfirming(false)
      }}
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (e.target === e.currentTarget) setMapOpen(false)
      }}
    >
      <div className="sb-panel__inner">
        <header className="sb-panel__head">
          <h2 id="sb-panel-title" className="sb-panel__title">
            Your map
          </h2>
          <button
            type="button"
            className="sb-btn sb-btn--quiet sb-btn--icon"
            onClick={() => setMapOpen(false)}
            aria-label="Close the map"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <SkillMap onNavigate={() => setMapOpen(false)} />
        <MapLegend />
        <DepthSwitch />
        <div className="sb-panel__foot">
          <p className="sb-panel__note">
            {storageOk
              ? 'Your answers are kept in this browser only. Nothing is sent anywhere.'
              : 'This browser is not letting the page keep your answers, so they will be gone when you leave.'}
          </p>
          {confirming ? (
            <p className="sb-panel__confirm">
              Clear every answer and level for this post?{' '}
              <button
                type="button"
                className="sb-btn sb-btn--warn"
                onClick={() => {
                  reset()
                  setConfirming(false)
                }}
              >
                Yes, clear it
              </button>{' '}
              <button type="button" className="sb-link-btn" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </p>
          ) : (
            <button type="button" className="sb-link-btn" onClick={() => setConfirming(true)}>
              Start this post over
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

/** The small line of tools under the article header. */
export function StoryTools({ minutes, acts }: { minutes: number; acts: number }) {
  const { setMapOpen } = useStory()
  return (
    <div className="sb-tools">
      <span>
        {acts} {acts === 1 ? 'act' : 'acts'} · about {minutes} minutes · answers stay in your
        browser
      </span>
      <button type="button" className="sb-link-btn" onClick={() => setMapOpen(true)}>
        Open your map
      </button>
    </div>
  )
}
