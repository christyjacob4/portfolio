'use client'

// Act 1: a model that reads one word at a time, passing one box along.
// A toy model of fading: each step keeps KEEP of what the box held.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { ANIMAL_INDEX, IT_INDEX, TIRED } from './example'

export const KEEP = 0.72
/** How much of "animal" is left when the model reaches "tired" (about 5%). */
export const ANIMAL_LEFT_AT_END = Math.pow(KEEP, TIRED.length - 1 - ANIMAL_INDEX)

/** Which word the model has just read at each scroll step, and whether the parallel row is lit. */
const STEPS = [
  { t: 1, parallel: false },
  { t: 5, parallel: false },
  { t: IT_INDEX, parallel: false },
  { t: TIRED.length - 1, parallel: false },
  { t: TIRED.length - 1, parallel: true },
]

export function Telephone() {
  const { step } = useStep(0)
  const s = STEPS[Math.min(step, STEPS.length - 1)]
  const t = s.t
  const animal = Math.pow(KEEP, t - ANIMAL_INDEX)

  return (
    <div className="tf-tel" data-parallel={s.parallel ? '' : undefined}>
      <div className="tf-tel__lane">
        <p className="tf-tel__lane-label">
          One word at a time <span>step {t + 1} of {TIRED.length}</span>
        </p>
        <div className="tf-tel__words" role="img" aria-label={`The model has read up to "${TIRED[t]}". About ${Math.round(animal * 100)}% of "animal" is left in its box.`}>
          {TIRED.map((w, j) => {
            const read = j <= t
            const strength = read ? Math.pow(KEEP, t - j) : 0
            const isAnimal = j === ANIMAL_INDEX
            return (
              <div key={j} className={cx('tf-tel__col', read && 'is-read', j === t && 'is-now')}>
                <div className="tf-tel__barbox">
                  <div
                    className="tf-tel__bar"
                    style={{
                      height: `${strength * 100}%`,
                      background: isAnimal ? palette.warn : withAlpha(palette.text, 0.35),
                    }}
                  />
                  {isAnimal && read ? (
                    <span className="tf-tel__pct" style={{ bottom: `calc(${strength * 100}% + 2px)` }}>
                      {Math.round(strength * 100)}%
                    </span>
                  ) : null}
                </div>
                <span className={cx('tf-tel__word', isAnimal && 'is-animal')}>{w}</span>
              </div>
            )
          })}
        </div>
        <p className="tf-tel__legend">
          Bar height: how much of each word is still in the box.{' '}
          <span style={{ color: palette.warn }}>animal</span> is the one that matters here.
        </p>
      </div>

      <div className={cx('tf-tel__lane', 'tf-tel__lane--par', s.parallel && 'is-lit')}>
        <p className="tf-tel__lane-label">
          Every word at once <span>{s.parallel ? '1 step' : 'later in this post'}</span>
        </p>
        <div className="tf-tel__par" aria-hidden={!s.parallel}>
          {TIRED.map((w, j) => (
            <span key={j} className={cx('tf-tel__pword', j === IT_INDEX && 'is-it', j === ANIMAL_INDEX && 'is-animal')}>
              {w}
            </span>
          ))}
        </div>
        {s.parallel ? (
          <p className="tf-tel__legend">
            <em>it</em> can look straight at <em>animal</em>, at full strength, and all eleven words
            are handled in the same step.
          </p>
        ) : null}
      </div>
    </div>
  )
}
