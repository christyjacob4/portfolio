'use client'

// Act 3: the sealed box. A piece arrives as a number, the number picks a row
// of a table, and the row (a list of numbers) is all the model works with.

import React, { useMemo, useState } from 'react'
import { useStep } from '@/components/story/figure'
import { divergingFill } from '@/components/story/palette'
import { normals } from '@/components/story/seeded'
import { cx } from '@/components/story/util'
import { SPLITS } from './example'

const PIECE = SPLITS.mississippi[1]
const ROWS = [PIECE[1] - 2, PIECE[1] - 1, PIECE[1], PIECE[1] + 1, PIECE[1] + 2]

/** True when dark text reads better than light text on the cell for value x. */
function darkTextOn(x: number): boolean {
  const c = Math.max(-1, Math.min(1, x))
  const a = 0.08 + Math.abs(c) * 0.82
  const base = c < 0 ? [0x4a, 0xa8, 0xe8] : [0xf5, 0xb5, 0x4a]
  const page = [10, 10, 11]
  const lin = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const lum = (rgb: number[]) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
  const bgL = lum(base.map((v, i) => v * a + page[i] * (1 - a)))
  const light = (lum([0xec, 0xe8, 0xe1]) + 0.05) / (bgL + 0.05)
  const dark = (bgL + 0.05) / (lum([6, 18, 10]) + 0.05)
  return dark > light
}

export function SealedBox() {
  const { step } = useStep(0)
  const [hover, setHover] = useState<number | null>(null)
  const vec = useMemo(() => normals(27126, 8).map((x) => Math.round(x * 0.8 * 100) / 100), [])
  const s = Math.min(step, 3)

  return (
    <div className="tk-box" data-step={s}>
      <div className={cx('tk-box__stage', s >= 0 && 'is-on')}>
        <p className="tk-box__label">1. The piece arrives as a number</p>
        <div className="tk-box__piece">
          <span className="tk-box__text">{PIECE[0]}</span>
          <span className="tk-box__arrow" aria-hidden="true">
            becomes
          </span>
          <span className="tk-box__id">{PIECE[1]}</span>
        </div>
      </div>

      <div className={cx('tk-box__stage', s >= 1 && 'is-on')}>
        <p className="tk-box__label">2. The number picks a row of a table</p>
        <ul className="tk-box__table" aria-label="Rows of the embedding table">
          {ROWS.map((r, k) => (
            <li key={r} className={cx('tk-box__row', (k === 0 || k === ROWS.length - 1) && 'is-far', s >= 1 && r === PIECE[1] && 'is-pick')}>
              <span className="tk-box__rowid">row {r}</span>
              <span className="tk-box__rowdots" aria-hidden="true">
                {r === PIECE[1] && s >= 1 ? vec.slice(0, 3).join('  ') + '  …' : '0.xx  −0.xx  0.xx  …'}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className={cx('tk-box__stage', s >= 2 && 'is-on')}>
        <p className="tk-box__label">3. The row is all the model gets</p>
        <div className="tk-box__vec" role="group" aria-label="The row of numbers for the piece issippi">
          {vec.map((x, i) => (
            <button
              key={i}
              type="button"
              className={cx('tk-box__cell', hover === i && 'is-hover', darkTextOn(x / 1.6) && 'is-strong')}
              style={{ background: divergingFill(x / 1.6) }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => setHover(i)}
              aria-label={`Number ${i + 1} of the row: ${x}`}
            >
              {x.toFixed(2)}
            </button>
          ))}
          <span className="tk-box__more" aria-hidden="true">
            … and hundreds more
          </span>
        </div>
        <p className="tk-box__read" aria-live="polite">
          {hover == null
            ? 'Tap a number to see what it says.'
            : `Number ${hover + 1} is ${vec[hover]}. It is one number. It does not say “s”, “i” or “p”.`}
        </p>
      </div>

      <div className={cx('tk-box__stage', 'tk-box__verdict', s >= 3 && 'is-on')}>
        <p className="tk-box__label">Where are the letters?</p>
        <div className="tk-box__lost">
          <span className="tk-box__letters" aria-hidden="true">
            {[...PIECE[0]].map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </span>
          <span>are not written anywhere in the row. The model never looks them up.</span>
        </div>
      </div>
    </div>
  )
}
