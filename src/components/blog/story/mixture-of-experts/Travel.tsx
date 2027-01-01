'use client'

// Act 6: four devices, two experts each. Tokens are routed, sent to the device
// that holds their expert (all-to-all), computed, and sent back. With uneven
// routing one device does most of the work and the others wait.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'

const DEVICES = 4
const PER_DEVICE = 4
const LETTERS = 'abcdefghijklmnop'.split('')
const TONES = [palette.accent, palette.q, palette.k, palette.v]

// Expert (1 to 8) chosen by each of the 16 tokens, four tokens per device. Made up.
const ROUTES = {
  even: [3, 5, 1, 7, 2, 8, 6, 4, 5, 1, 4, 8, 7, 3, 2, 6],
  uneven: [5, 5, 1, 6, 6, 8, 5, 5, 5, 6, 4, 5, 7, 5, 6, 3],
}
type Mode = keyof typeof ROUTES
const deviceOf = (expert: number) => Math.ceil(expert / 2) - 1

type Tok = { letter: string; home: number; expert: number; dest: number }

function tokens(mode: Mode): Tok[] {
  return ROUTES[mode].map((expert, i) => ({
    letter: LETTERS[i],
    home: Math.floor(i / PER_DEVICE),
    expert,
    dest: deviceOf(expert),
  }))
}

function Chip({ t, tone, tag }: { t: Tok; tone: boolean; tag?: boolean }) {
  return (
    <span
      className={cx('mo-chip', tone && 'is-tone')}
      style={tone ? ({ '--tone': TONES[t.dest] } as React.CSSProperties) : undefined}
      title={`token ${t.letter}, expert E${t.expert}`}
    >
      {t.letter}
      {tag ? <i>E{t.expert}</i> : null}
    </span>
  )
}

/** Four devices with two experts each: route, send, compute, send back. */
export function AllToAll() {
  const { step } = useStep(0)
  const [mode, setMode] = useState<Mode>('even')
  const s = Math.min(step, 4)
  const toks = tokens(mode)
  const loads = Array.from({ length: DEVICES }, (_, d) => toks.filter((t) => t.dest === d).length)
  const maxLoad = Math.max(...loads)
  const busy = Math.round((PER_DEVICE / maxLoad) * 100)
  const moved = s === 2 || s === 3

  return (
    <div className="mo-dev">
      <Segmented
        label="Routing"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'even', label: 'Even routing' },
          { value: 'uneven', label: 'Uneven routing' },
        ]}
      />
      <div className="mo-dev__rows" role="img" aria-label={`Four devices. Tokens per device after routing: ${loads.join(', ')}.`}>
        {Array.from({ length: DEVICES }, (_, d) => {
          const here = moved ? toks.filter((t) => t.dest === d).sort((a, b) => a.expert - b.expert || a.letter.localeCompare(b.letter)) : toks.filter((t) => t.home === d)
          return (
            <div className="mo-dev__row" key={d}>
              <div className="mo-dev__id">
                <b style={{ color: TONES[d] }}>D{d + 1}</b>
                <span>
                  E{2 * d + 1}, E{2 * d + 2}
                </span>
              </div>
              <div className="mo-dev__lane">
                {here.map((t) => (
                  <Chip key={t.letter} t={t} tone={s >= 1 && s <= 3} tag={s === 1} />
                ))}
              </div>
              {s === 3 ? (
                <span className={cx('mo-dev__load', loads[d] === maxLoad && loads[d] > PER_DEVICE && 'is-slow')}>
                  <i style={{ width: `${(loads[d] / 11) * 100}%` }} aria-hidden="true" />
                  <b>{loads[d]} {loads[d] === 1 ? 'token' : 'tokens'}</b>
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
      <p className="mo-dev__note" aria-live="polite">
        {s === 0 && 'Each device holds 4 tokens of the batch and two experts.'}
        {s === 1 && 'Each token’s router picks one expert. The colour is the device that holds it.'}
        {s === 2 && 'All-to-all: every device sends each token to the device that holds its expert.'}
        {s === 3 && (
          <>
            Each device works through its tokens. The layer is done when the slowest is.{' '}
            <strong>Devices busy: {busy}%</strong>
          </>
        )}
        {s === 4 && 'Results go back to the device each token came from. The tokens continue to the next layer.'}
      </p>
    </div>
  )
}
