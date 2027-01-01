'use client'

// Act 1: the same loop twice. A thermostat and a cluster both hold two numbers,
// what is wanted and what is there, and a hand that moves one toward the other.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { cx } from '@/components/story/util'

type Mode = 'thermo' | 'k8s'

const CFG = {
  thermo: {
    min: 10,
    max: 30,
    wanted: 21,
    start: 16,
    unit: '°C',
    wantedName: 'Temperature you set',
    actualName: 'Temperature of the room',
    who: 'Thermostat',
    below: (d: number) => `${d}° too cold. Turn the heater on.`,
    above: (d: number) => `${d}° too warm. Turn the heater off.`,
    equal: 'Equal. Do nothing.',
    hand: 'Heater on: the room warms by 1°.',
    handDown: 'Heater off: the room cools by 1°.',
    slider: 'Room temperature',
  },
  k8s: {
    min: 0,
    max: 6,
    wanted: 3,
    start: 2,
    unit: '',
    wantedName: 'Copies in the Deployment',
    actualName: 'Copies running',
    who: 'Controller',
    below: (d: number) => `${d} short. Create ${d === 1 ? 'a pod' : 'pods'}.`,
    above: (d: number) => `${d} too many. Delete ${d === 1 ? 'a pod' : 'pods'}.`,
    equal: 'Equal. Do nothing.',
    hand: 'One more pod is created.',
    handDown: 'One pod is deleted.',
    slider: 'Pods running',
  },
} as const

export function LoopDial() {
  const [mode, setMode] = useState<Mode>('thermo')
  const [actual, setActual] = useState<Record<Mode, number>>({
    thermo: CFG.thermo.start,
    k8s: CFG.k8s.start,
  })
  const cfg = CFG[mode]
  const a = actual[mode]
  const diff = cfg.wanted - a
  const pos = (v: number) => `${((v - cfg.min) / (cfg.max - cfg.min)) * 100}%`
  const ticks = Array.from({ length: cfg.max - cfg.min + 1 }, (_, i) => cfg.min + i)
  const coarse = mode === 'thermo' ? 5 : 1
  const set = (v: number) => setActual((s) => ({ ...s, [mode]: v }))
  const act = () => set(a + Math.sign(diff))

  return (
    <div className="k8-dial">
      <Segmented
        label="Which loop"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'thermo', label: 'A thermostat' },
          { value: 'k8s', label: 'A cluster' },
        ]}
      />

      <div
        className="k8-dial__track"
        role="img"
        aria-label={`${cfg.wantedName}: ${cfg.wanted}${cfg.unit}. ${cfg.actualName}: ${a}${cfg.unit}.`}
      >
        <div className="k8-dial__lab k8-dial__lab--up" style={{ left: pos(cfg.wanted) }}>
          <span>wanted</span>
          <b>
            {cfg.wanted}
            {cfg.unit}
          </b>
        </div>
        <div className="k8-dial__bar">
          {ticks.map((t) => (
            <i
              key={t}
              className={cx('k8-dial__tick', (t - cfg.min) % coarse === 0 && 'is-major')}
              style={{ left: pos(t) }}
            />
          ))}
          <i className="k8-dial__want" style={{ left: pos(cfg.wanted) }} />
          <i className={cx('k8-dial__now', diff === 0 && 'is-ok')} style={{ left: pos(a) }} />
        </div>
        <div className="k8-dial__lab k8-dial__lab--down" style={{ left: pos(a) }}>
          <b>
            {a}
            {cfg.unit}
          </b>
          <span>actual</span>
        </div>
      </div>

      <Slider
        label={`${cfg.slider}. Drag it away from the wanted value`}
        value={a}
        min={cfg.min}
        max={cfg.max}
        onChange={set}
        format={(v) => `${v}${cfg.unit}`}
      />

      <ol className="k8-dial__steps" aria-label="One round of the loop">
        <li>
          <span className="k8-dial__k">Look</span>
          <span>
            Wanted {cfg.wanted}
            {cfg.unit}. Actual {a}
            {cfg.unit}.
          </span>
        </li>
        <li>
          <span className="k8-dial__k">Compare</span>
          <span>{diff === 0 ? 'No difference.' : `Difference: ${Math.abs(diff)}${cfg.unit}.`}</span>
        </li>
        <li className={cx('is-act', diff === 0 && 'is-ok')}>
          <span className="k8-dial__k">{cfg.who}</span>
          <span>{diff === 0 ? cfg.equal : diff > 0 ? cfg.below(diff) : cfg.above(-diff)}</span>
        </li>
      </ol>

      <div className="k8-row">
        <button type="button" className="sb-btn" onClick={act} disabled={diff === 0}>
          Run one round
        </button>
        <p className="k8-hint">{diff === 0 ? 'Nothing to correct.' : diff > 0 ? cfg.hand : cfg.handDown}</p>
      </div>
    </div>
  )
}
