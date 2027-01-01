'use client'

import React from 'react'
import { DEFAULT_TARGET, LEVEL_NAMES, MAX_LEVEL } from '@/lib/story/levels'
import { useLevels, usePlacement, useStory } from './store'
import { cx } from './util'

/** Five short segments, filled up to the level, with a tick over the target. */
export function LevelMeter({
  level,
  target = DEFAULT_TARGET,
  size = 'md',
}: {
  level: number
  target?: number
  size?: 'sm' | 'md'
}) {
  return (
    <span
      className={cx('sb-meter', size === 'sm' && 'sb-meter--sm')}
      role="img"
      aria-label={`Level ${level} of ${MAX_LEVEL}: ${LEVEL_NAMES[level].toLowerCase()}`}
    >
      {Array.from({ length: MAX_LEVEL }, (_, i) => (
        <span
          key={i}
          className={cx('sb-meter__seg', i < level && 'is-on', i + 1 === target && 'is-target')}
        />
      ))}
    </span>
  )
}

/**
 * The skill map: every skill, its level, and a link to its act.
 * variant "full" for the page and the map panel; "rail" for the narrow
 * left-hand list on wide screens.
 */
export function SkillMap({
  variant = 'full',
  onNavigate,
}: {
  variant?: 'full' | 'rail'
  onNavigate?: () => void
}) {
  const { config, activeAct } = useStory()
  const lv = useLevels()
  const pl = usePlacement()
  const target = config.target ?? DEFAULT_TARGET

  if (variant === 'rail') {
    return (
      <ol className="sb-rail__list">
        {config.skills.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.act}`}
              className={cx('sb-rail__item', activeAct === s.act && 'is-active')}
              aria-current={activeAct === s.act ? 'location' : undefined}
              onClick={onNavigate}
            >
              <span className="sb-rail__n">{i + 1}</span>
              <span className="sb-rail__title">{s.title}</span>
              <LevelMeter level={lv[s.id]} target={target} size="sm" />
            </a>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <ol className="sb-map">
      {config.skills.map((s, i) => {
        const folded = pl.folded.includes(s.act)
        const suggested = pl.suggest === s.act
        return (
          <li key={s.id} className={cx('sb-map__row', suggested && 'is-suggested')}>
            <span className="sb-map__n" aria-hidden="true">
              {i + 1}
            </span>
            <span className="sb-map__text">
              <a href={`#${s.act}`} className="sb-map__title" onClick={onNavigate}>
                {s.title}
              </a>
              <span className="sb-map__can">{s.can}</span>
              {folded || suggested ? (
                <span className="sb-map__tags">
                  {suggested ? <span className="sb-tag sb-tag--accent">Start here</span> : null}
                  {folded ? <span className="sb-tag">Folded to a recap</span> : null}
                </span>
              ) : null}
            </span>
            <span className="sb-map__level">
              <LevelMeter level={lv[s.id]} target={target} />
              <span className="sb-map__name">{LEVEL_NAMES[lv[s.id]]}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** One-line legend for the map. */
export function MapLegend() {
  const { config } = useStory()
  const target = config.target ?? DEFAULT_TARGET
  return (
    <p className="sb-map__legend">
      Levels go from 0 (new to you) to 5 (can teach it). The tick marks the aim,{' '}
      {LEVEL_NAMES[target].toLowerCase()}. Answering questions raises a level; reading an act takes
      it to 2.
    </p>
  )
}
