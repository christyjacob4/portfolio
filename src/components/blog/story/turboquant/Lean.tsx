'use client'

// Act 5: a lean against random error. A toy pair of estimators, the real
// scores of the running method, and what a lean does to softmax.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { fmt } from './example'
import { estimatePairs, slopeThroughOrigin, type Pair } from './sim'
import { bellError, bellLevels } from './math'
import { rng } from '@/components/story/seeded'

const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

// ---------------------------------------------------------------------------
// Two toy estimators
// ---------------------------------------------------------------------------

export function TwoEstimators() {
  const [n, setN] = useState('10000')
  const [run, setRun] = useState(1)
  const N = Number(n)
  const { a, b } = useMemo(() => {
    const r = rng(300 + run)
    let a = 0
    for (let i = 0; i < N; i++) a += 0.05 * (2 * r() - 1)
    return { a, b: -0.01 * N }
  }, [N, run])
  const max = Math.max(Math.abs(a), Math.abs(b))
  return (
    <div className="tq-two">
      <p className="tq-cap">
        Every true value is 1. Estimator A is off by up to 5% in a random direction each time. Estimator B is always 1% low. Add up{' '}
        {fmtInt(N)} estimates of each and look at how far the total is from {fmtInt(N)}.
      </p>
      <Segmented
        label="How many estimates to add up"
        value={n}
        onChange={setN}
        options={[
          { value: '10', label: '10' },
          { value: '100', label: '100' },
          { value: '1000', label: '1,000' },
          { value: '10000', label: '10,000' },
        ]}
      />
      <div className="tq-two__rows" role="img" aria-label={`Total error after ${fmtInt(N)} estimates: A ${fmt(a, 1)}, B ${fmt(b, 1)}`}>
        {[
          { name: 'A: random', v: a, color: palette.k },
          { name: 'B: leaning', v: b, color: palette.warn },
        ].map((r) => (
          <div className="tq-two__row" key={r.name}>
            <span className="tq-two__name">{r.name}</span>
            <span className="tq-two__track">
              <span className="tq-two__fill" style={{ width: `${Math.max(0.6, (Math.abs(r.v) / max) * 100)}%`, background: r.color }} />
            </span>
            <strong className="tq-two__num">
              {r.v > 0 ? '+' : r.v < 0 ? '−' : ''}
              {Math.abs(r.v).toFixed(Math.abs(r.v) < 10 ? 2 : 0)}
            </strong>
          </div>
        ))}
      </div>
      <div className="tq-place__btns">
        <button type="button" className="sb-btn" onClick={() => setRun((x) => x + 1)}>
          Draw A again
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The scores of the real method
// ---------------------------------------------------------------------------

function Scatter({ pairs, which, color, title, slope, theory }: { pairs: Pair[]; which: 'rounded' | 'corrected'; color: string; title: string; slope: number; theory?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(300)
  const H = w < 380 ? Math.max(170, w * 0.6) : Math.min(280, Math.max(200, w * 0.85))
  const left = 34
  const bottom = 26
  const pw = w - left - 8
  const ph = H - bottom - 8
  const lo = -0.6
  const hi = 1.0
  const sx = (x: number) => left + ((x - lo) / (hi - lo)) * pw
  const sy = (y: number) => 8 + ph - ((y - lo) / (hi - lo)) * ph
  const ticks = [-0.5, 0, 0.5, 1]
  return (
    <div className="tq-scat">
      <p className="tq-bell__title">{title}</p>
      <div ref={ref} className="tq-bars">
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={`${title}. Estimated score against true score for ${pairs.length} keys. The fitted slope is ${fmt(slope, 3)}.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={w - 8} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? palette.ruleStrong : palette.rule} />
              <line y1={8} y2={8 + ph} x1={sx(t)} x2={sx(t)} stroke={t === 0 ? palette.ruleStrong : palette.rule} />
              <text x={left - 5} y={sy(t) + 4} textAnchor="end" className="tq-axis">
                {t < 0 ? `−${-t}` : t}
              </text>
              <text x={sx(t)} y={H - 8} textAnchor="middle" className="tq-axis">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          <line x1={sx(lo)} y1={sy(lo)} x2={sx(hi)} y2={sy(hi)} stroke={palette.ink} strokeDasharray="4 4" strokeWidth={1.2} />
          {pairs.map((p, i) => (
            <circle key={i} cx={sx(p.truth)} cy={sy(p[which])} r={2.3} fill={color} opacity={0.55} />
          ))}
          <line x1={sx(lo)} y1={sy(lo * slope)} x2={sx(hi)} y2={sy(hi * slope)} stroke={color} strokeWidth={2} />
        </svg>
      </div>
      <p className="tq-bell__sub">
        Fitted slope <strong>{fmt(slope, 3)}</strong>
        {theory ? ` (1 minus the error: ${fmt(theory, 3)})` : ' (a slope of 1 means no lean)'}
      </p>
    </div>
  )
}

export function ScoreScatter({ initialBits = '2' }: { initialBits?: string }) {
  const [bits, setBits] = useState(initialBits)
  const b = Number(bits)
  const pairs = useMemo(() => estimatePairs(0, 300, b), [b])
  const truth = pairs.map((p) => p.truth)
  const sr = slopeThroughOrigin(truth, pairs.map((p) => p.rounded))
  const sc = slopeThroughOrigin(truth, pairs.map((p) => p.corrected))
  const theory = 1 - bellError(bellLevels(b))
  return (
    <div className="tq-bell">
      <Segmented
        label="Bits per number"
        value={bits}
        onChange={setBits}
        options={[
          { value: '2', label: '2 bits' },
          { value: '3', label: '3 bits' },
          { value: '4', label: '4 bits' },
        ]}
      />
      <div className="tq-bell__pair">
        <Scatter pairs={pairs} which="rounded" color={palette.warn} title={`Rounding alone, ${b} bits`} slope={sr} theory={theory} />
        <Scatter pairs={pairs} which="corrected" color={palette.accent} title={`Rounding, ${b - 1} ${b - 1 === 1 ? 'bit' : 'bits'}, plus one sign bit`} slope={sc} />
      </div>
      <p className="tq-cap">
        Each dot is one key scored against the same query. The dashed line is where a perfect estimate would sit.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Running totals
// ---------------------------------------------------------------------------

export function RunningTotal() {
  const [bits, setBits] = useState('3')
  const [n, setN] = useState('1000')
  const N = Number(n)
  const [data, setData] = useState<{ bits: string; pairs: Pair[]; count: number }>({ bits: '', pairs: [], count: 0 })
  const cache = useRef<{ bits: string; pairs: Pair[] }>({ bits: '', pairs: [] })
  const [ref, w] = useWidth<HTMLDivElement>(560)
  // Score only as many keys as are asked for, a few milliseconds at a time, so the page
  // stays responsive and the chart grows while the scoring runs.
  useEffect(() => {
    let dead = false
    if (cache.current.bits !== bits) cache.current = { bits, pairs: [] }
    const mine = cache.current
    const b = Number(bits)
    const step = () => {
      if (dead) return
      const t0 = performance.now()
      while (mine.pairs.length < N && performance.now() - t0 < 16) {
        mine.pairs.push(...estimatePairs(mine.pairs.length, Math.min(N, mine.pairs.length + 25), b))
      }
      setData({ bits, pairs: mine.pairs, count: mine.pairs.length })
      if (mine.pairs.length < N) setTimeout(step, 0)
    }
    step()
    return () => {
      dead = true
    }
  }, [bits, N])
  const have = data.bits === bits ? Math.min(N, data.count) : 0
  const done = have >= N
  const view = useMemo(() => data.pairs.slice(0, have), [data, have])
  const { rc, cc, trueSum, rEnd, cEnd } = useMemo(() => {
    const rc: number[] = []
    const cc: number[] = []
    let r = 0
    let c = 0
    let t = 0
    for (const p of view) {
      r += p.rounded - p.truth
      c += p.corrected - p.truth
      t += p.truth
      rc.push(r)
      cc.push(c)
    }
    return { rc, cc, trueSum: t, rEnd: r, cEnd: c }
  }, [view])
  const H = 230
  const left = 46
  const pw = w - left - 10
  const ph = H - 34
  const ext = Math.max(0.5, ...rc.map(Math.abs), ...cc.map(Math.abs)) * 1.1
  const sx = (i: number) => left + (i / Math.max(1, N - 1)) * pw
  const sy = (v: number) => 8 + ph / 2 - (v / ext) * (ph / 2)
  const path = (a: number[]) => {
    const step = Math.max(1, Math.floor(a.length / 400))
    let d = ''
    for (let i = 0; i < a.length; i += step) d += `${d ? 'L' : 'M'} ${sx(i).toFixed(1)} ${sy(a[i]).toFixed(1)} `
    return d
  }
  const nice = (v: number) => {
    const p = 10 ** Math.floor(Math.log10(ext))
    const s = ext / p > 5 ? 2 * p : ext / p > 2 ? p : p / 2
    return s
  }
  const tickStep = nice(ext)
  const yt: number[] = []
  for (let t = -Math.floor(ext / tickStep) * tickStep; t <= ext; t += tickStep) yt.push(Number(t.toFixed(6)))
  return (
    <div className="tq-two">
      <div className="tq-snap__controls">
        <Segmented label="Bits per number" value={bits} onChange={setBits} options={[{ value: '2', label: '2 bits' }, { value: '3', label: '3 bits' }, { value: '4', label: '4 bits' }]} />
        <Segmented
          label="Keys added up"
          value={n}
          onChange={setN}
          options={[
            { value: '10', label: '10' },
            { value: '100', label: '100' },
            { value: '1000', label: '1,000' },
            { value: '10000', label: '10,000' },
          ]}
        />
      </div>
      <p className="tq-cap">
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.warn }} /> rounding alone, {bits} bits</span>
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.accent }} /> rounding, {Number(bits) - 1} {Number(bits) - 1 === 1 ? 'bit' : 'bits'}, plus the sign bit</span>
      </p>
      <div ref={ref} className="tq-bars">
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={done ? `Total error in the scores after ${fmtInt(N)} keys: rounding alone ${fmt(rEnd, 1)}, with the correction ${fmt(cEnd, 1)}, out of a true total of ${fmt(trueSum, 0)}.` : `Scoring keys: ${fmtInt(have)} of ${fmtInt(N)} done.`}>
          {yt.map((t) => (
            <g key={t}>
              <line x1={left} x2={w - 10} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? palette.ruleStrong : palette.rule} />
              <text x={left - 6} y={sy(t) + 4} textAnchor="end" className="tq-axis">
                {t < 0 ? `−${-t}` : t > 0 ? `+${t}` : '0'}
              </text>
            </g>
          ))}
          <path d={path(rc)} fill="none" stroke={palette.warn} strokeWidth={2} />
          <path d={path(cc)} fill="none" stroke={palette.accent} strokeWidth={2} />
          <text x={left + pw / 2} y={H - 6} textAnchor="middle" className="tq-axis">
            number of keys added up (1 to {fmtInt(N)})
          </text>
        </svg>
      </div>
      {done ? (
        <div className="tq-place__read">
          <div>
            <span className="tq-read__k">True total</span>
            <strong className="tq-read__v is-plain">{fmt(trueSum, 1)}</strong>
            <span className="tq-read__s">of {fmtInt(N)} scores added up</span>
          </div>
          <div>
            <span className="tq-read__k">Rounding alone</span>
            <strong className="tq-read__v is-bad">{rEnd < 0 ? '−' : '+'}{fmt(Math.abs(rEnd), 1)}</strong>
            <span className="tq-read__s">off by {fmt(Math.abs(rEnd / trueSum) * 100, 1)}%</span>
          </div>
          <div>
            <span className="tq-read__k">With the sign bit</span>
            <strong className="tq-read__v">{cEnd < 0 ? '−' : '+'}{fmt(Math.abs(cEnd), 1)}</strong>
            <span className="tq-read__s">off by {fmt(Math.abs(cEnd / trueSum) * 100, 2)}%</span>
          </div>
        </div>
      ) : (
        <div className="tq-progress" role="status">
          <span className="tq-read__s">
            Scoring keys: {fmtInt(have)} of {fmtInt(N)}
          </span>
          <span className="tq-progress__bar" aria-hidden="true">
            <span style={{ width: `${(have / N) * 100}%` }} />
          </span>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// What a lean does to softmax
// ---------------------------------------------------------------------------

const LOGITS = [5.5, 4.6, 4.2, 3.4, 3.0, 2.4, 1.6, 0]
const WORDS = ['token 1', 'token 2', 'token 3', 'token 4', 'token 5', 'token 6', 'token 7', 'token 8']
const soft = (x: number[]) => {
  const m = Math.max(...x)
  const e = x.map((v) => Math.exp(v - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

export function SoftmaxShrink() {
  const [f, setF] = useState(0.88)
  const truth = soft(LOGITS)
  const shrunk = soft(LOGITS.map((x) => x * f))
  return (
    <div className="tq-two">
      <Slider label="Every score comes out this fraction of its true size" value={f} min={0.6} max={1} step={0.01} onChange={setF} format={(v) => fmt(v)} />
      <p className="tq-cap">
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.ink }} /> attention weights from the true scores</span>
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.warn }} /> weights from the leaning scores</span>
      </p>
      <div className="tq-soft" role="img" aria-label={`Attention weights over eight tokens. The top token gets ${fmt(truth[0] * 100, 0)}% from true scores and ${fmt(shrunk[0] * 100, 0)}% from scores scaled by ${fmt(f)}.`}>
        {WORDS.map((w, i) => (
          <div className="tq-soft__row" key={w}>
            <span className="tq-soft__name">{w}</span>
            <span className="tq-soft__track">
              <span className="tq-soft__true" style={{ width: `${truth[i] * 100}%` }} />
              <span className="tq-soft__fill" style={{ width: `${shrunk[i] * 100}%` }} />
            </span>
            <span className="tq-soft__num">{fmt(shrunk[i] * 100, 0)}%</span>
          </div>
        ))}
      </div>
      <p className="tq-cap">
        The top token gets {fmt(truth[0] * 100, 0)}% with true scores and {fmt(shrunk[0] * 100, 0)}% with leaning ones. The weights of the last four tokens together go from {fmt(truth.slice(4).reduce((a, b) => a + b, 0) * 100, 0)}% to {fmt(shrunk.slice(4).reduce((a, b) => a + b, 0) * 100, 0)}%.
      </p>
    </div>
  )
}
