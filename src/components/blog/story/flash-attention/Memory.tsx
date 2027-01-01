'use client'

// Act 2: a GPU has two kinds of memory. MemoryLevels shows their sizes and
// speeds (Dao et al. 2022, section 2.1). TripsTimeline steps through the eight
// steps of standard attention, with the width of each trip drawn to scale:
// bytes moved divided by the 1.5 TB/s of far memory. The arithmetic segments
// are drawn the same width each time and are not to scale.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import {
  busSeconds,
  fmtBytes,
  fmtInt,
  fmtTime,
  HBM_GB_HIGH,
  HBM_GB_LOW,
  HBM_TBS,
  SM_COUNT,
  SRAM_KB_PER_SM,
  SRAM_TBS,
  standardSteps,
} from './example'

/** The two kinds of memory: size and speed. */
export function MemoryLevels() {
  return (
    <div className="fa-levels">
      <div className="fa-levels__card is-near">
        <p className="fa-levels__tag">Near memory</p>
        <p className="fa-levels__name">On-chip SRAM</p>
        <p className="fa-levels__line">
          <strong>{SRAM_KB_PER_SM} KB</strong> in each of {SM_COUNT} processors
        </p>
        <p className="fa-levels__line">
          about <strong>20 MB</strong> in all
        </p>
        <p className="fa-levels__speedlabel">Speed: about {SRAM_TBS} TB/s</p>
        <span className="fa-levels__speed" aria-hidden="true">
          <span style={{ width: '100%' }} />
        </span>
      </div>
      <div className="fa-levels__card is-far">
        <p className="fa-levels__tag">Far memory</p>
        <p className="fa-levels__name">HBM, the GPU’s main memory</p>
        <p className="fa-levels__line">
          <strong>
            {HBM_GB_LOW} to {HBM_GB_HIGH} GB
          </strong>
        </p>
        <p className="fa-levels__line">about 2,000 times more room</p>
        <p className="fa-levels__speedlabel">Speed: {HBM_TBS} to 2.0 TB/s</p>
        <span className="fa-levels__speed" aria-hidden="true">
          <span style={{ width: `${(HBM_TBS / SRAM_TBS) * 100}%` }} />
        </span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

type Chip = { id: string; label: string; big?: boolean }

const chipRole = (id: string) =>
  id === 'Q' ? 'q' : id === 'K' ? 'k' : id === 'V' ? 'v' : id === 'O' ? 'o' : 'g'

const FAR_AFTER: string[][] = [
  ['Q', 'K', 'V'],
  ['Q', 'K', 'V'],
  ['Q', 'K', 'V', 'S'],
  ['Q', 'K', 'V', 'S'],
  ['Q', 'K', 'V', 'S'],
  ['Q', 'K', 'V', 'S', 'P'],
  ['Q', 'K', 'V', 'S', 'P'],
  ['Q', 'K', 'V', 'S', 'P', 'O'],
]
const NEAR: string[][] = [['Q', 'K'], ['Q', 'K', 'S'], ['S'], ['S'], ['S', 'P'], ['P'], ['P', 'V'], ['P', 'V', 'O']]
/** What moved on this step, drawn lit in the box it arrived in. */
const MOVED: string[][] = [['Q', 'K'], ['S'], ['S'], ['S'], ['P'], ['P'], ['P', 'V'], ['O']]

const chipFor = (id: string): Chip => ({
  id,
  label: id,
  big: id === 'S' || id === 'P',
})

function Chips({ ids, lit }: { ids: string[]; lit: string[] }) {
  return (
    <span className="fa-chips">
      {ids.map((id) => {
        const c = chipFor(id)
        return (
          <span
            key={id}
            className={cx('fa-chip', `is-${chipRole(id)}`, c.big && 'is-big', lit.includes(id) && 'is-lit')}
          >
            {c.label}
          </span>
        )
      })}
    </span>
  )
}

const SHORT = ['read Q K', 'multiply', 'write S', 'read S', 'softmax', 'write P', 'read P V', 'write O']

const LENGTH_OPTIONS = [
  { value: '1024', label: '1,024' },
  { value: '4096', label: '4,096' },
  { value: '16384', label: '16,384' },
]

/** The eight steps of standard attention for one head, with the trips drawn to scale. Driven by <Steps>. */
export function TripsTimeline() {
  const { step } = useStep(0)
  const [len, setLen] = useState('16384')
  const n = Number(len)
  const steps = standardSteps(n)
  const i = Math.min(step, steps.length - 1)
  const s = steps[i]
  const times = steps.map((t) => busSeconds(t.bytes))
  const total = times.reduce((a, b) => a + b, 0)
  const computeW = 4 // percent, same for every arithmetic segment
  const room = 100 - computeW * steps.filter((t) => t.kind === 'compute').length
  const widths = steps.map((t, k) => (t.kind === 'compute' ? computeW : Math.max(0.7, (times[k] / total) * room)))
  const moving = s.kind !== 'compute'
  // A trip that is under 2% of the ruler is drawn as a hairline: say so in words.
  const tiny = steps.map((t, k) => t.kind !== 'compute' && (times[k] / total) * room < 2)
  const tinyIds = steps.filter((_, k) => tiny[k])
  const tinyText = tinyIds.map((t) => String(t.id)).join(' and ')
  const tinyTimes = tinyIds.map((t) => fmtTime(times[t.id - 1])).join(' and ')
  const dir = s.kind === 'read' ? '→' : s.kind === 'write' ? '←' : '·'
  const working = s.kind === 'compute' || s.id === 8

  return (
    <div className="fa-trips" data-step={i}>
      <div className="fa-trips__head">
        <p className="fa-trips__title">
          <span className="fa-trips__n">{s.id}</span> {s.title}
          <span className="fa-trips__detail">{s.detail}</span>
        </p>
        <Segmented label="Length N" value={len} onChange={setLen} options={LENGTH_OPTIONS} />
      </div>

      <div className="fa-trips__diagram">
        <div className="fa-trips__box is-far">
          <p className="fa-trips__boxname">Far memory</p>
          <Chips ids={FAR_AFTER[i]} lit={s.kind === 'write' ? MOVED[i] : []} />
        </div>
        <div className={cx('fa-trips__arrow', moving && 'is-moving')} aria-hidden="true">
          <span className="fa-trips__glyph">{dir}</span>
          <span className="fa-trips__bytes">{moving ? fmtBytes(s.bytes) : ''}</span>
        </div>
        <div className="fa-trips__box is-near">
          <p className="fa-trips__boxname">Near memory</p>
          <Chips ids={NEAR[i]} lit={s.kind === 'read' || s.id === 2 || s.id === 5 ? MOVED[i] : []} />
        </div>
      </div>

      <p className={cx('fa-trips__units', working ? 'is-working' : 'is-waiting')}>
        <span className="fa-trips__dot" aria-hidden="true" />
        Arithmetic units: {s.id === 8 ? 'working, then a small write' : working ? 'working' : 'waiting for data'}
      </p>

      <div className="fa-trips__ruler">
        <p className="fa-trips__rulerlabel">
          {moving ? (
            tiny[i] ? (
              <>
                Step {s.id}: <strong>{fmtTime(times[i])}</strong>, too short to draw (the thin mark)
              </>
            ) : (
              <>
                Time on the bus, to scale. Step {s.id}: <strong>{fmtTime(times[i])}</strong>
              </>
            )
          ) : (
            <>Step {s.id}: arithmetic, not drawn to scale</>
          )}
        </p>
        <div className="fa-trips__bar" role="img" aria-label={`Bus time of each step at N = ${fmtInt(n)}: ${steps.map((t, k) => (t.kind === 'compute' ? `step ${t.id} arithmetic` : `step ${t.id} ${fmtTime(times[k])}`)).join(', ')}`}>
          {steps.map((t, k) => (
            <span
              key={t.id}
              className={cx('fa-trips__seg', t.kind === 'compute' && 'is-compute', tiny[k] && 'is-tiny', k === i && 'is-now', k < i && 'is-past')}
              style={{ width: `${widths[k]}%` }}
            >
              {widths[k] > 3 ? <i>{t.id}</i> : null}
              {widths[k] > 11 ? <b>{SHORT[k]}</b> : null}
            </span>
          ))}
        </div>
        <p className="fa-trips__total">
          All the trips together: <strong>{fmtTime(total)}</strong> for one head.
          {tinyIds.length > 0 ? (
            <>
              {' '}
              Step{tinyIds.length > 1 ? 's' : ''} {tinyText} <span className="fa-trips__times">({tinyTimes}) </span>{tinyIds.length > 1 ? 'are' : 'is'} too short to draw.
            </>
          ) : null}
        </p>
      </div>
    </div>
  )
}
