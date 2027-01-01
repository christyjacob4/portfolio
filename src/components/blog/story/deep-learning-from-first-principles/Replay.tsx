'use client'

// Act 8: the real training run as a replay, with the first-layer weights turning
// from noise into stroke detectors. All data comes from train_digits.py, a real
// run on MNIST.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useReducedMotion } from '@/components/story/util'
import { Pix } from './Pix'
import { fmt, nice } from './example'
import {
  REPLAY_DIFFS,
  REPLAY_DIFF_SCALE,
  REPLAY_STEPS,
  REPLAY_TEST_ACC,
  REPLAY_TEST_LOSS,
  REPLAY_W0,
  REPLAY_W0_SCALE,
} from './data-training'

const decode = (s: string, scale: number) => Array.from(s, (c) => ((parseInt(c, 16) - 7) / 7) * scale)

const STEPS_PER_EPOCH = 938
const LAST = REPLAY_STEPS.length - 1
const LOG_MAX = Math.log(1 + REPLAY_STEPS[LAST])
const lx = (step: number) => Math.log(1 + step) / LOG_MAX

const UNITS = 12

/** The whole training run: curves, and the first-layer weights at each checkpoint. */
export function TrainingReplay() {
  const [idx, setIdx] = useState(LAST)
  const [view, setView] = useState<'added' | 'raw'>('added')
  const [playing, setPlaying] = useState(false)
  const reduced = useReducedMotion()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!playing || idx >= LAST) return
    timer.current = setTimeout(() => setIdx((i) => Math.min(LAST, i + 1)), idx < 5 ? 750 : 560)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [playing, idx])

  const step = REPLAY_STEPS[idx]
  const w0 = useMemo(() => decode(REPLAY_W0, REPLAY_W0_SCALE), [])
  const diff = useMemo(() => decode(REPLAY_DIFFS[idx], REPLAY_DIFF_SCALE), [idx])
  const units = useMemo(
    () =>
      Array.from({ length: UNITS }, (_, u) => {
        const d = diff.slice(u * 784, (u + 1) * 784)
        return view === 'added' ? d : d.map((v, i) => v + w0[u * 784 + i])
      }),
    [diff, w0, view],
  )
  const epoch = step / STEPS_PER_EPOCH
  const W = 100
  const accPts = REPLAY_STEPS.map((s, i) => `${(4 + lx(s) * 92).toFixed(2)},${(46 - (REPLAY_TEST_ACC[i] / 100) * 42).toFixed(2)}`).join(' ')
  const lossAt = (i: number) => `${(4 + lx(REPLAY_STEPS[i]) * 92).toFixed(2)},${(46 - (Math.min(2.4, REPLAY_TEST_LOSS[i]) / 2.4) * 42).toFixed(2)}`
  const lossPts = REPLAY_STEPS.map((_, i) => lossAt(i)).join(' ')
  const mx = 4 + lx(step) * 92

  function play() {
    if (reduced) {
      setIdx(LAST)
      return
    }
    setIdx(0)
    setPlaying(true)
  }

  return (
    <div className="dl-replay">
      <div className="dl-replay__top">
        <button type="button" className="sb-btn" onClick={play} disabled={playing && idx < LAST}>
          {playing && idx < LAST ? 'Training…' : 'Replay from the start'}
        </button>
        <p className="dl-replay__now" aria-live="polite">
          step <b>{nice(step)}</b> of {nice(REPLAY_STEPS[LAST])}
          {step > 0 ? <> · epoch {fmt(epoch, 1)}</> : <> · before training</>}
        </p>
      </div>
      <div className="dl-replay__charts">
        <div>
          <p className="dl-replay__ctitle">
            Accuracy on the 10,000 test images <b style={{ color: palette.accent }}>{fmt(REPLAY_TEST_ACC[idx], 1)}%</b>
          </p>
          <svg className="dl-replay__svg" viewBox={`0 0 ${W} 50`} role="img" aria-label={`Test accuracy rises from ${fmt(REPLAY_TEST_ACC[0], 1)} percent to ${fmt(REPLAY_TEST_ACC[LAST], 1)} percent. At step ${step} it is ${fmt(REPLAY_TEST_ACC[idx], 1)} percent.`}>
            <line x1="4" y1="46" x2="96" y2="46" stroke={palette.ruleStrong} />
                        <polyline points={accPts} fill="none" stroke={palette.accent} strokeWidth="1.5" strokeOpacity="0.4" />
            <polyline points={REPLAY_STEPS.slice(0, idx + 1).map((s, i) => `${(4 + lx(s) * 92).toFixed(2)},${(46 - (REPLAY_TEST_ACC[i] / 100) * 42).toFixed(2)}`).join(' ')} fill="none" stroke={palette.accent} strokeWidth="2.4" />
            <circle cx={mx} cy={46 - (REPLAY_TEST_ACC[idx] / 100) * 42} r="1.8" fill={palette.accent} stroke="#09090b" strokeWidth="0.6" />
          </svg>
        </div>
        <div>
          <p className="dl-replay__ctitle">
            Loss <b style={{ color: palette.warn }}>{fmt(REPLAY_TEST_LOSS[idx], 2)}</b>
            <span> on the test images</span>
          </p>
          <svg className="dl-replay__svg" viewBox={`0 0 ${W} 50`} role="img" aria-label={`Test loss falls from about 2.3 to about 0.3. At step ${step} the test loss is ${fmt(REPLAY_TEST_LOSS[idx], 2)}.`}>
            <line x1="4" y1="46" x2="96" y2="46" stroke={palette.ruleStrong} />
            <polyline points={lossPts} fill="none" stroke={palette.warn} strokeWidth="1.5" strokeOpacity="0.4" />
            <polyline points={REPLAY_STEPS.slice(0, idx + 1).map((_, i) => lossAt(i)).join(' ')} fill="none" stroke={palette.warn} strokeWidth="2.4" />
            <circle cx={mx} cy={46 - (Math.min(2.4, REPLAY_TEST_LOSS[idx]) / 2.4) * 42} r="1.8" fill={palette.warn} stroke="#09090b" strokeWidth="0.6" />
          </svg>
        </div>
      </div>
      <div className="dl-replay__axis" aria-hidden="true">
        {[1, 10, 100, 1000, 4690].map((t) => (
          <span key={t} style={{ left: `${4 + lx(t) * 92}%` }}>
            {t === 1 ? 'step 1' : nice(t)}
          </span>
        ))}
      </div>
      <div className="dl-replay__wtop">
        <p>
          Twelve of the 128 first-layer neurons, drawn as 28 × 28 pictures. Amber: the neuron adds this pixel’s ink. Blue: it subtracts it.
        </p>
        <Segmented
          label="What to draw"
          value={view}
          onChange={setView}
          options={[
            { value: 'added', label: 'What training added' },
            { value: 'raw', label: 'The weights' },
          ]}
        />
      </div>
      <div className="dl-replay__units" role="group" aria-label="Twelve first-layer neurons as pictures">
        {units.map((u, i) => (
          <Pix key={i} values={u} mode="signed" max={REPLAY_DIFF_SCALE} label={`First-layer neuron ${i + 1} at step ${step}`} />
        ))}
      </div>
    </div>
  )
}
