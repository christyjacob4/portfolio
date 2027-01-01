'use client'

// Act 4: the leash. A toy policy over the six replies is pushed towards the
// scorer's high scores; a slider sets how tightly it is held near its starting
// point. The best policy for each leash is computed exactly (start x exp(score / beta)).

import React, { useMemo } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useStoryValue } from '@/components/story/store'
import {
  BETA_MAX,
  BETA_MIN,
  ORDER,
  P1,
  REPLY,
  avgQuality,
  avgScore,
  betaFromLeash,
  fmt,
  kl,
  policyAt,
  vec,
} from './example'
import { LineChart, ProbRows } from './Shared'

const STEPS = Array.from({ length: 51 }, (_, i) => i * 2)
const CURVE = STEPS.map((t) => {
  const p = policyAt(betaFromLeash(t))
  return { t, score: avgScore(p), quality: avgQuality(p), dist: kl(p) }
})

export function LeashDial({ initial = 0 }: { initial?: number }) {
  const [t, setT] = useStoryValue('leash', initial)
  const beta = betaFromLeash(t)
  const p = useMemo(() => policyAt(beta), [beta])
  const score = avgScore(p)
  const quality = avgQuality(p)
  const dist = kl(p)
  const hi = p[ORDER.indexOf('H')]
  const top = ORDER[p.indexOf(Math.max(...p))]
  const start = avgScore(vec(P1))

  let note: string
  if (dist < 0.02) note = 'The policy has barely moved. Held this tight, it is still the model you started with.'
  else if (hi > 0.5)
    note = `More than half of all replies are now ${REPLY.H.name.toLowerCase()}. The scorer loves it, and it was never a reply anyone chose as best.`
  else if (quality > 0.66) note = 'The useful replies have grown and the bad ones have faded. Here the score and real quality still rise together.'
  else note = `The most likely reply is now ${REPLY[top].name}. The score keeps climbing, and real quality has started to fall.`

  return (
    <div className="rf rf-leash">
      <div className="rf-leash__control">
        <Slider
          label="Leash"
          value={t}
          min={0}
          max={100}
          step={1}
          onChange={setT}
          format={(v) => (v === 0 ? 'tight' : v === 100 ? 'none' : `${v}% loosened`)}
        />
        <p className="rf-leash__beta">
          Leash weight β = <b>{fmt(beta, beta < 1 ? 2 : 1)}</b>{' '}
          <span>
            (from {BETA_MAX} to {BETA_MIN})
          </span>
        </p>
      </div>

      <ProbRows values={p} ghost={vec(P1)} label="Chance the policy writes each reply" emphasis="H" />
      <p className="rf-leash__legend">Bar: chance the policy writes it. Tick: where it started.</p>

      <div className="rf-leash__stats">
        <div className="rf-stat">
          <span className="rf-stat__n">{fmt(score, 1)}</span>
          <span className="rf-stat__l">Scorer’s score (starts at {fmt(start, 1)})</span>
        </div>
        <div className="rf-stat rf-stat--good">
          <span className="rf-stat__n">{fmt(quality, 2)}</span>
          <span className="rf-stat__l">Real quality, 0 to 1 (toy)</span>
        </div>
        <div className="rf-stat">
          <span className="rf-stat__n">{fmt(dist, 2)}</span>
          <span className="rf-stat__l">Distance from start</span>
        </div>
      </div>

      <div className="rf-leash__charts">
        <div>
          <p className="rf-leash__ctitle">The scorer’s score</p>
          <LineChart
            label="Average score from the scorer as the leash loosens: it only goes up."
            series={[{ xs: CURVE.map((c) => c.t), ys: CURVE.map((c) => c.score), color: palette.accent }]}
            x={[0, 100]}
            y={[2, 6]}
            marker={t}
            height={84}
            xTicks={[{ v: 0, text: 'tight' }, { v: 100, text: 'none' }]}
            yTicks={[2, 4, 6].map((v) => ({ v, text: String(v) }))}
          />
        </div>
        <div>
          <p className="rf-leash__ctitle">What people would really want (toy)</p>
          <LineChart
            label="What people would really want as the leash loosens: it rises, then falls."
            series={[{ xs: CURVE.map((c) => c.t), ys: CURVE.map((c) => c.quality), color: palette.v }]}
            x={[0, 100]}
            y={[0, 1]}
            marker={t}
            height={84}
            xTicks={[{ v: 0, text: 'tight' }, { v: 100, text: 'none' }]}
            yTicks={[0, 0.5, 1].map((v) => ({ v, text: String(v) }))}
          />
        </div>
      </div>
      <p className="rf-leash__note" aria-live="polite">
        {note}
      </p>
    </div>
  )
}
