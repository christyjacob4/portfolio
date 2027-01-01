'use client'

// Acts 1 to 3: the long narrow valley. One picture (ValleyCanvas) is reused by
// every figure that rolls a ball down it. The valley is an illustration of the idea,
// not the real loss surface of the digit network.

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx, useReducedMotion, useWidth } from '@/components/story/util'
import { Chart } from './Chart'
import {
  CURV_ACROSS,
  START,
  STEPS,
  X_RANGE,
  Y_STRETCH,
  bestSGD,
  fmt,
  loss,
  lossAt,
  simAdam,
  simMomentum,
  simSGD,
  type Pt,
} from './example'

export const OPT_COLOR = { sgd: palette.k, momentum: palette.q, adam: palette.v } as const
export const OPT_NAME = { sgd: 'Plain gradient descent', momentum: 'Momentum', adam: 'Adam' } as const
type OptId = keyof typeof OPT_COLOR

/** Steps until the loss first drops under the threshold, or null. */
export function stepsToReach(path: Pt[], threshold = 0.1): number | null {
  for (let i = 0; i < path.length; i++) if (lossAt(path[i]) < threshold) return i
  return null
}

function useRelease(total: number, key: string) {
  // While a release is playing, `run` holds how many steps are shown. Any change to the
  // settings (the key) goes back to showing the whole path.
  const [run, setRun] = useState<{ key: string; t: number } | null>(null)
  const reduced = useReducedMotion()
  const raf = useRef<number | null>(null)
  const stop = () => {
    if (raf.current != null) cancelAnimationFrame(raf.current)
    raf.current = null
  }
  useEffect(() => stop, [])
  const release = useCallback(() => {
    stop()
    if (reduced) {
      setRun(null)
      return
    }
    setRun({ key, t: 0 })
    const t0 = performance.now()
    const tick = (now: number) => {
      const n = Math.min(total, Math.floor(((now - t0) / 1000) * 26))
      setRun({ key, t: n })
      if (n < total) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [reduced, total, key])
  const t = run && run.key === key ? run.t : total
  return [t, release] as const
}

export interface CanvasSeries {
  id: OptId | string
  label: string
  color: string
  path: Pt[]
  shape?: 'circle' | 'square' | 'diamond'
  faint?: boolean
  width?: number
}

function Mark({ x, y, color, shape = 'circle', r = 6 }: { x: number; y: number; color: string; shape?: string; r?: number }) {
  if (shape === 'square') return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={color} stroke={palette.ink} strokeWidth="1.2" />
  if (shape === 'diamond') return <polygon points={`${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}`} fill={color} stroke={palette.ink} strokeWidth="1.2" />
  return <circle cx={x} cy={y} r={r} fill={color} stroke={palette.ink} strokeWidth="1.2" />
}

/** The valley, its contour lines, and any number of paths. */
export function ValleyCanvas({
  series,
  t,
  start = START,
  onStart,
  arrow,
  label,
  phoneStretch,
}: {
  series: CanvasSeries[]
  t: number
  start?: Pt
  onStart?: (p: Pt) => void
  /** A velocity arrow drawn at the ball of one series. */
  arrow?: { from: Pt; to: Pt; color: string }
  label: string
  /** On a phone, draw the valley this many times taller than it is, so paths that crowd each other spread out. */
  phoneStretch?: number
}) {
  const [box, width] = useWidth<HTMLDivElement>(320)
  const uid = useId().replace(/:/g, '')
  const W = Math.min(width, 840)
  const sx = W / (2 * X_RANGE)
  const stretch = phoneStretch && W <= 560 ? phoneStretch : Y_STRETCH
  const H = phoneStretch && W <= 560 ? Math.round(2.4 * sx * stretch) : Math.round(W * (W > 560 ? 0.44 : 0.52))
  const X = (x: number) => W / 2 + x * sx
  const Y = (y: number) => H / 2 - y * sx * stretch
  const levels = [1, 4, 16, 64]
  const ref = useRef<SVGSVGElement>(null)
  const click = (e: React.MouseEvent) => {
    if (!onStart || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const py = ((e.clientY - r.top) / r.height) * H
    const x = Math.max(-X_RANGE + 1, Math.min(X_RANGE - 1, (px - W / 2) / sx))
    const y = Math.max(-1.2, Math.min(1.2, -(py - H / 2) / (sx * stretch)))
    onStart([x, y])
  }
  return (
    <div ref={box} className="op-valley">
      <svg ref={ref} width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onClick={click} style={{ cursor: onStart ? 'crosshair' : undefined }}>
        <clipPath id={`${uid}c`}>
          <rect x="0" y="0" width={W} height={H} />
        </clipPath>
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} fill="rgba(255,255,255,0.02)" stroke={palette.rule} />
        <g clipPath={`url(#${uid}c)`}>
          {levels.map((c) => (
            <ellipse key={c} cx={X(0)} cy={Y(0)} rx={Math.sqrt(2 * c) * sx} ry={Math.sqrt((2 * c) / CURV_ACROSS) * sx * stretch} fill="none" stroke={palette.ruleStrong} strokeWidth="1" />
          ))}
          {series.map((s) => {
            const n = Math.min(t, s.path.length - 1)
            const pts = s.path.slice(0, n + 1)
            const ball = pts[pts.length - 1]
            return (
              <g key={s.id} opacity={s.faint ? 0.35 : 1}>
                <polyline points={pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeLinejoin="round" />
                {pts.map((p, i) =>
                  i % 2 === 0 && i > 0 && i < pts.length - 1 ? <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="2" fill={s.color} /> : null,
                )}
                {!s.faint ? <Mark x={X(ball[0])} y={Y(ball[1])} color={s.color} shape={s.shape} /> : null}
              </g>
            )
          })}
          {arrow ? (
            <g>
              <line x1={X(arrow.from[0])} y1={Y(arrow.from[1])} x2={X(arrow.to[0])} y2={Y(arrow.to[1])} stroke={arrow.color} strokeWidth="2.5" />
              <circle cx={X(arrow.to[0])} cy={Y(arrow.to[1])} r="3.5" fill={arrow.color} />
            </g>
          ) : null}
        </g>
        <circle cx={X(0)} cy={Y(0)} r="7" fill="none" stroke={palette.accent} strokeWidth="2" />
        <circle cx={X(start[0])} cy={Y(start[1])} r="3" fill="none" stroke={palette.ink} strokeWidth="1.5" />
        <text x={X(start[0])} y={Y(start[1]) - 10} fontSize="12" fill={palette.text} textAnchor="middle">
          start
        </text>
        <text x={X(0)} y={Y(0) + (H > 200 ? 26 : 22)} fontSize="12" fill={palette.accent} textAnchor="middle">
          bottom
        </text>
        <text x={W - 8} y={H - 8} fontSize="12" fill={palette.muted} textAnchor="end">
          along: gentle
        </text>
        <text x={8} y={H - 8} fontSize="12" fill={palette.muted}>
          across: steep ({stretch}× taller)
        </text>
      </svg>
    </div>
  )
}

function Legend({ items }: { items: { color: string; label: string; shape?: string }[] }) {
  return (
    <ul className="op-legend">
      {items.map((i) => (
        <li key={i.label}>
          <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
            <line x1="0" y1="7" x2="16" y2="7" stroke={i.color} strokeWidth="2" />
            <Mark x={8} y={7} color={i.color} shape={i.shape} r={4} />
          </svg>
          {i.label}
        </li>
      ))}
    </ul>
  )
}

function verdict(path: Pt[]) {
  const last = path[path.length - 1]
  const L = lossAt(last)
  const hit = stepsToReach(path)
  const blew = !Number.isFinite(L) || L > 1e4 || path.length < STEPS + 1
  return { L, hit, blew }
}

const fmtLoss = (L: number) => (L >= 100 ? L.toFixed(0) : L >= 1 ? L.toFixed(1) : L >= 0.01 ? L.toFixed(2) : L < 1e-4 ? '0.0000' : L.toFixed(4))

function Row({ color, shape, name, setting, path }: { color: string; shape?: string; name: string; setting: string; path: Pt[] }) {
  const v = verdict(path)
  return (
    <div className={cx('op-row', v.blew && 'is-bad', v.hit != null && 'is-ok')}>
      <span className="op-row__name">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <Mark x={7} y={7} color={color} shape={shape} r={5} />
        </svg>
        {name}
        <small>{setting}</small>
      </span>
      <span className="op-row__res">
        {v.blew ? (
          <>
            <b>Blew up.</b> The steps grew instead of shrinking.
          </>
        ) : v.hit != null ? (
          <>
            Loss under 0.1 after <b>{v.hit}</b> steps. After 100: <b>{fmtLoss(v.L)}</b>
          </>
        ) : (
          <>
            After 100 steps the loss is still <b>{fmtLoss(v.L)}</b>
          </>
        )}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1
// ---------------------------------------------------------------------------

/** The bowl of the last post, made narrower. How many steps does the best step size need? */
export function RatioLab() {
  const [logr, setLogr] = useState(Math.log10(9))
  const ratio = Math.round(10 ** logr)
  const { eta, steps } = bestSGD(ratio)
  const [box, width] = useWidth<HTMLDivElement>(320)
  const W = Math.min(width, 840)
  const H = 150
  const rx = W / 2 - 16
  const ry = Math.max(3, Math.min(H / 2 - 10, rx / Math.sqrt(ratio)))
  const presets = [1, 9, 100, 1000]
  return (
    <div className="op-ratio">
      <div ref={box} className="op-ratio__pic">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A bowl that is ${ratio} times steeper across than along. Drawn to scale, its outline is ${Math.sqrt(ratio).toFixed(1)} times longer than it is tall.`}>
          <rect x="0.5" y="0.5" width={W - 1} height={H - 1} fill="rgba(255,255,255,0.02)" stroke={palette.rule} />
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <ellipse key={f} cx={W / 2} cy={H / 2} rx={rx * f} ry={Math.max(1, ry * f)} fill="none" stroke={palette.ruleStrong} />
          ))}
          <circle cx={W / 2} cy={H / 2} r="4" fill={palette.accent} />
          <text x={W - 8} y={H - 8} fontSize="12" fill={palette.muted} textAnchor="end">
            drawn to scale
          </text>
        </svg>
      </div>
      <Slider label="How many times steeper across than along" value={logr} min={0} max={3} step={0.02} onChange={setLogr} format={() => `${ratio}`} />
      <div className="op-ratio__presets" role="group" aria-label="Preset steepness">
        {presets.map((p) => (
          <button key={p} type="button" className={cx('op-chip', ratio === p && 'is-on')} onClick={() => setLogr(Math.log10(p))}>
            {p === 9 ? '9 (last post)' : p}
          </button>
        ))}
      </div>
      <dl className="op-stats">
        <div>
          <dt>Best step size</dt>
          <dd>{eta.toFixed(eta < 0.01 ? 4 : 3)}</dd>
        </div>
        <div>
          <dt>Steps to cover 99% of the way</dt>
          <dd className={cx(steps > 150 && 'is-bad')}>{ratio === 1 ? 1 : Math.ceil(steps).toLocaleString('en-US')}</dd>
        </div>
      </dl>
    </div>
  )
}

/** Pick the path you expect. Used inside a <Pick>. */
export function PathGuess() {
  const pick = usePick()
  const real = useMemo(() => simSGD(0.018, 60), [])
  const W = 200
  const H = 104
  const sx = W / (2 * X_RANGE)
  const X = (x: number) => W / 2 + x * sx
  const Y = (y: number) => H / 2 - y * sx * Y_STRETCH
  const straight: Pt[] = [START, [0, 0]]
  const arc: Pt[] = Array.from({ length: 30 }, (_, i) => {
    const u = i / 29
    return [START[0] * (1 - u), START[1] * (1 - u) * (1 - u) * (1 - u)] as Pt
  })
  const options: { v: string; name: string; path: Pt[] }[] = [
    { v: 'a', name: 'A', path: arc },
    { v: 'b', name: 'B', path: straight },
    { v: 'c', name: 'C', path: real },
  ]
  const resolved = !pick || pick.resolved
  const [release, setRelease] = useState(0)
  return (
    <div className="op-guess">
      <div className="op-guess__opts">
        {options.map((o) => {
          const isAnswer = pick?.answer?.includes(o.v)
          const wrong = pick?.wrong.includes(o.v)
          return (
            <button
              key={o.v}
              type="button"
              disabled={!pick || resolved || wrong}
              className={cx('op-guess__opt', pick?.selected.includes(o.v) && 'is-selected', wrong && 'is-wrong', resolved && isAnswer && 'is-answer')}
              aria-label={`Path ${o.name}: ${o.v === 'a' ? 'a smooth curve that flattens out, sliding down the left slope and then along the valley floor' : o.v === 'b' ? 'a straight line from the start to the bottom' : 'a zigzag from wall to wall while creeping along the valley'}`}
              onClick={() => pick?.pick(o.v)}
            >
              <svg viewBox={`${X(-8.2)} 0 ${X(1.6) - X(-8.2)} ${H}`} role="presentation" aria-hidden="true">
                {[1, 4, 16, 64].map((c) => (
                  <ellipse key={c} cx={X(0)} cy={Y(0)} rx={Math.sqrt(2 * c) * sx} ry={Math.sqrt((2 * c) / CURV_ACROSS) * sx * Y_STRETCH} fill="none" stroke={palette.ruleStrong} />
                ))}
                <polyline points={o.path.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')} fill="none" stroke={wrong ? palette.faint : palette.ink} strokeWidth="1.6" strokeLinejoin="round" />
                <circle cx={X(0)} cy={Y(0)} r="5" fill="none" stroke={palette.accent} strokeWidth="1.5" />
                <circle cx={X(START[0])} cy={Y(START[1])} r="3.5" fill={palette.ink} />
              </svg>
              <span>{o.name}</span>
            </button>
          )
        })}
      </div>
      {resolved ? (
        <div className="op-guess__real">
          <p className="op-guess__cap">What plain gradient descent really does here (step size 0.018, the biggest that is safe):</p>
          <RealPath key={release} />
          <button type="button" className="op-btn" onClick={() => setRelease((r) => r + 1)}>
            Release it again
          </button>
        </div>
      ) : null}
    </div>
  )
}

function RealPath() {
  const path = useMemo(() => simSGD(0.018, STEPS), [])
  const [t, release] = useRelease(STEPS, 'real')
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      release()
    }
  }, [release])
  return <ValleyCanvas series={[{ id: 'sgd', label: OPT_NAME.sgd, color: OPT_COLOR.sgd, path }]} t={t} label="The path of plain gradient descent: it jumps from wall to wall across the valley while creeping along it." />
}

/** Plain gradient descent on the valley, with a step size slider and the loss for every step size. */
export function ValleyLab() {
  const [eta, setEta] = useState(0.01)
  const path = useMemo(() => simSGD(eta), [eta])
  const [t, release] = useRelease(path.length - 1, String(eta))
  const curve = useMemo(() => {
    const pts: [number, number][] = []
    for (let e = 0.001; e <= 0.0251; e += 0.0005) {
      const p = simSGD(e)
      const L = lossAt(p[p.length - 1])
      pts.push([e, Math.min(L, 5000)])
    }
    return pts
  }, [])
  const here = lossAt(path[path.length - 1])
  const v = verdict(path)
  return (
    <div className="op-lab">
      <ValleyCanvas
        series={[{ id: 'sgd', label: OPT_NAME.sgd, color: OPT_COLOR.sgd, path }]}
        t={t}
        label={`Plain gradient descent with step size ${eta}: after 100 steps the loss is ${fmtLoss(here)}, from a start of 64.8.`}
      />
      <div className="op-controls">
        <Slider label="Step size" value={eta} min={0.001} max={0.025} step={0.0005} onChange={setEta} format={(x) => x.toFixed(4)} />
        <button type="button" className="op-btn" onClick={release}>
          Release
        </button>
      </div>
      <Row color={OPT_COLOR.sgd} name="Plain gradient descent" setting={`step size ${eta.toFixed(4)}`} path={path} />
      <p className="op-sub">Loss after 100 steps, for every step size. Lower is better. It started at 64.8.</p>
      <Chart
        series={[{ id: 'c', label: 'loss after 100 steps', color: palette.k, points: curve }]}
        xDomain={[0.001, 0.025]}
        yDomain={[0.1, 5000]}
        yLog
        xTicks={[0.005, 0.01, 0.015, 0.02, 0.025].map((x) => ({ v: x, label: x.toFixed(3) }))}
        yTicks={[{ v: 0.1 }, { v: 1 }, { v: 10 }, { v: 100 }, { v: 1000, label: '1000' }]}
        xLabel="step size"
        bands={[{ from: 0.0205, to: 0.025, label: 'steps grow', }]}
        marker={{ x: eta, color: palette.ink }}
        hline={{ y: 1, label: 'loss 1', color: palette.muted }}
        height={190}
        aria={`Loss after 100 steps against step size. It falls steadily from about 19 at step size 0.001 to a lowest value of about 0.5 at 0.019, then jumps to huge values above 0.02.`}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 2
// ---------------------------------------------------------------------------

/** Momentum with a slider for beta, plain gradient descent faint behind it. */
export function MomentumLab() {
  const [beta, setBeta] = useState(0.9)
  const [eta, setEta] = useState(0.006)
  const path = useMemo(() => simMomentum(eta, beta), [eta, beta])
  const ghost = useMemo(() => simSGD(0.018), [])
  const [t, release] = useRelease(STEPS, `${eta}-${beta}`)
  // the velocity arrow: where the ball is going next (scaled for display)
  const i = Math.min(t, path.length - 2)
  const a = path[i]
  const b = path[i + 1]
  const arrow = b ? { from: a, to: [a[0] + (b[0] - a[0]) * 3, a[1] + (b[1] - a[1]) * 3] as Pt, color: palette.ink } : undefined
  return (
    <div className="op-lab">
      <Legend
        items={[
          { color: OPT_COLOR.momentum, label: `Momentum (beta ${beta.toFixed(2)})`, shape: 'square' },
          { color: OPT_COLOR.sgd, label: 'Plain gradient descent, for comparison' },
        ]}
      />
      <ValleyCanvas
        series={[
          { id: 'ghost', label: OPT_NAME.sgd, color: OPT_COLOR.sgd, path: ghost, faint: true },
          { id: 'mom', label: OPT_NAME.momentum, color: OPT_COLOR.momentum, path, shape: 'square' },
        ]}
        t={t}
        arrow={arrow}
        label={`Momentum with beta ${beta} and step size ${eta}, from the same start as plain gradient descent.`}
      />
      <div className="op-controls op-controls--two">
        <Slider label="Momentum (beta)" value={beta} min={0} max={0.99} step={0.01} onChange={setBeta} format={(x) => x.toFixed(2)} />
        <Slider label="Step size" value={eta} min={0.001} max={0.03} step={0.001} onChange={setEta} format={(x) => x.toFixed(3)} />
      </div>
      <div className="op-controls">
        <button type="button" className="op-btn" onClick={release}>
          Release
        </button>
        <span className="op-note">White arrow: the step the ball is about to take, drawn 3 times longer.</span>
      </div>
      <Row color={OPT_COLOR.momentum} shape="square" name="Momentum" setting={`beta ${beta.toFixed(2)}, step size ${eta.toFixed(3)}`} path={path} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: the race
// ---------------------------------------------------------------------------

const STARTS: { value: string; label: string; p: Pt }[] = [
  { value: 'a', label: 'Far left', p: START },
  { value: 'b', label: 'Low on the left', p: [-6, -0.6] },
  { value: 'c', label: 'Right side', p: [6.5, 1.0] },
]

/** The centre of the post: the same start, three optimizers, a step size each. */
export function RaceLab() {
  const [startId, setStartId] = useState('a')
  const [custom, setCustom] = useState<Pt | null>(null)
  const start = custom ?? STARTS.find((s) => s.value === startId)!.p
  const [etaS, setEtaS] = useState(0.019)
  const [etaM, setEtaM] = useState(0.006)
  const [etaA, setEtaA] = useState(0.4)
  const sgd = useMemo(() => simSGD(etaS, STEPS, start), [etaS, start])
  const mom = useMemo(() => simMomentum(etaM, 0.9, STEPS, start), [etaM, start])
  const adam = useMemo(() => simAdam(etaA, STEPS, start).path, [etaA, start])
  const key = `${etaS}-${etaM}-${etaA}-${start}`
  const [t, release] = useRelease(STEPS, key)
  const best = () => {
    setEtaS(0.019)
    setEtaM(0.006)
    setEtaA(0.4)
  }
  return (
    <div className="op-lab op-race">
      <Legend
        items={[
          { color: OPT_COLOR.sgd, label: 'Plain gradient descent' },
          { color: OPT_COLOR.momentum, label: 'Momentum (0.9)', shape: 'square' },
          { color: OPT_COLOR.adam, label: 'Adam', shape: 'diamond' },
        ]}
      />
      <ValleyCanvas
        series={[
          { id: 'sgd', label: OPT_NAME.sgd, color: OPT_COLOR.sgd, path: sgd, width: 1.5 },
          { id: 'mom', label: OPT_NAME.momentum, color: OPT_COLOR.momentum, path: mom, shape: 'square' },
          { id: 'adam', label: OPT_NAME.adam, color: OPT_COLOR.adam, path: adam, shape: 'diamond', width: 2.5 },
        ]}
        t={t}
        start={start}
        onStart={(p) => setCustom(p)}
        phoneStretch={4.5}
        label="Three balls start at the same point in the valley. Plain gradient descent zigzags and creeps. Momentum overshoots and settles. Adam heads for the bottom quickly."
      />
      <div className="op-controls">
        <Segmented
          label="Starting point"
          value={custom ? '' : startId}
          onChange={(v) => {
            setCustom(null)
            setStartId(v)
          }}
          options={STARTS.map((s) => ({ value: s.value, label: s.label }))}
        />
      </div>
      <div className="op-controls op-controls--three">
        <Slider label="Gradient descent step size" value={etaS} min={0.001} max={0.025} step={0.0005} onChange={setEtaS} format={(x) => x.toFixed(4)} />
        <Slider label="Momentum step size" value={etaM} min={0.001} max={0.04} step={0.001} onChange={setEtaM} format={(x) => x.toFixed(3)} />
        <Slider label="Adam step size" value={etaA} min={0.02} max={1.5} step={0.02} onChange={setEtaA} format={(x) => x.toFixed(2)} />
      </div>
      <div className="op-controls">
        <button type="button" className="op-btn op-btn--go" onClick={release}>
          Release
        </button>
        <button type="button" className="op-btn" onClick={best}>
          Reset step sizes
        </button>
      </div>
      <div className="op-rows">
        <Row color={OPT_COLOR.sgd} name="Gradient descent" setting={`step size ${etaS.toFixed(4)}`} path={sgd} />
        <Row color={OPT_COLOR.momentum} shape="square" name="Momentum" setting={`step size ${etaM.toFixed(3)}`} path={mom} />
        <Row color={OPT_COLOR.adam} shape="diamond" name="Adam" setting={`step size ${etaA.toFixed(2)}`} path={adam} />
      </div>
      <p className="op-note">Click the valley to move the start. Step sizes are not comparable between the three: each one means something different.</p>
    </div>
  )
}
