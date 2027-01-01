'use client'

// The opening: 784 numbers, and the same numbers folded into rows.

import React, { useEffect, useRef, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { Pix } from './Pix'
import { N_PIXELS, SEVEN } from './example'

const short = (v: number) => (v === 0 ? '0' : v >= 0.995 ? '1' : '.' + String(Math.round(v * 100)).padStart(2, '0'))

/**
 * The 7 as a long list of numbers, then folded into rows. The reader can change
 * how many numbers go in each row: only 28 makes the strokes line up.
 */
export function Unfold() {
  const [mode, setMode] = useState<'numbers' | 'picture'>('numbers')
  const [w, setW] = useState(28)
  const rows = Math.ceil(N_PIXELS / w)
  const wall = useRef<HTMLDivElement>(null)
  // Start the list a row above the first number that is not 0, so the first thing in view is the digit's ink.
  useEffect(() => {
    const el = wall.current
    if (!el) return
    const first = el.querySelector<HTMLElement>('span:not(.is-zero)')
    if (first) el.scrollTop = Math.max(0, first.offsetTop - el.offsetTop - 30)
  }, [mode])
  return (
    <div className="dl-unfold">
      <Segmented
        label="How to show the 784 numbers"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'numbers', label: 'As numbers' },
          { value: 'picture', label: 'As a picture' },
        ]}
      />
      {mode === 'numbers' ? (
        <>
          <div
            className="dl-wall"
            ref={wall}
            tabIndex={0}
            role="region"
            aria-label="The brightness of each of the 784 pixels, from 0 (black) to 1 (white). Scrolls."
          >
            {SEVEN.map((v, i) => (
              <span key={i} className={v === 0 ? 'is-zero' : undefined}>
                {short(v)}
              </span>
            ))}
          </div>
          <p className="dl-unfold__note">
            784 numbers, each between 0 (black) and 1 (white), in one long list. Scroll it. Which digit is it?
          </p>
        </>
      ) : (
        <>
          <div className="dl-unfold__pic">
            <Pix
              values={SEVEN}
              w={w}
              h={rows}
              label={`The same 784 numbers, ${w} to a row`}
              style={{ height: 'min(300px, 70cqw)', width: 'auto', maxWidth: '100%' }}
            />
          </div>
          <Slider label="Numbers per row" value={w} min={16} max={44} step={1} onChange={setW} />
          <p className="dl-unfold__note">
            {w === 28 ? (
              <>
                <strong>28 per row, 28 rows.</strong> The strokes line up and a 7 appears. The numbers did not change, only where each row starts.
              </>
            ) : (
              <>
                {w} per row, {rows} rows. Every row starts in the wrong place, so the strokes shear. Move the slider to 28.
              </>
            )}
          </p>
        </>
      )}
    </div>
  )
}
