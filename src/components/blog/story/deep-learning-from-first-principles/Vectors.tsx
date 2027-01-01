'use client'

// Act 1: a vector has a length and a direction. A two-pixel image you can drag,
// and the 7 dimmed and brightened.

import React, { useRef, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { Pix } from './Pix'
import { cosine, fmt, norm, SEVEN } from './example'

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const deg = (rad: number) => (rad * 180) / Math.PI

/** An image with two pixels is a point in a square. Drag it. */
export function ArrowLab() {
  const [p, setP] = useState({ a: 0.7, b: 0.4 })
  const svg = useRef<SVGSVGElement>(null)
  const len = Math.hypot(p.a, p.b)
  const ang = deg(Math.atan2(p.b, p.a))
  const S = 100
  const px = 6 + p.a * (S - 12)
  const py = S - 6 - p.b * (S - 12)

  function move(e: React.PointerEvent) {
    const r = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * S
    const y = ((e.clientY - r.top) / r.height) * S
    setP({ a: clamp01((x - 6) / (S - 12)), b: clamp01((S - 6 - y) / (S - 12)) })
  }
  const shade = (v: number) => `rgba(236, 232, 225, ${v})`
  return (
    <div className="dl-arrow">
      <div className="dl-arrow__plot">
        <svg
          ref={svg}
          viewBox={`0 0 ${S} ${S}`}
          className="dl-arrow__svg"
          onPointerDown={(e) => {
            ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
            move(e)
          }}
          onPointerMove={(e) => {
            if (e.buttons) move(e)
          }}
          role="img"
          aria-label={`A point in a square. Pixel one is ${fmt(p.a)}, pixel two is ${fmt(p.b)}. The arrow from the corner has length ${fmt(len)} and points ${Math.round(ang)} degrees up from the first axis.`}
        >
          <rect x="6" y="6" width={S - 12} height={S - 12} fill="rgba(255,255,255,0.025)" stroke={palette.rule} />
          <line x1="6" y1={S - 6} x2="6" y2="6" stroke={palette.ruleStrong} />
          <line x1="6" y1={S - 6} x2={S - 6} y2={S - 6} stroke={palette.ruleStrong} />
          <line x1="6" y1={S - 6} x2={px} y2={py} stroke={palette.accent} strokeWidth="1.6" />
          <path
            d={`M${6 + 16} ${S - 6} A16 16 0 0 0 ${6 + 16 * Math.cos((ang * Math.PI) / 180)} ${S - 6 - 16 * Math.sin((ang * Math.PI) / 180)}`}
            fill="none"
            stroke={palette.q}
            strokeWidth="0.9"
          />
          <circle cx={px} cy={py} r="14" fill="transparent" style={{ cursor: 'grab', touchAction: 'none' }} />
          <circle cx={px} cy={py} r="3.2" fill={palette.accent} stroke="#09090b" strokeWidth="1" />
        </svg>
        <p className="dl-arrow__axes">
          <span>across: pixel 1</span>
          <span>up: pixel 2</span>
        </p>
      </div>
      <div className="dl-arrow__side">
        <div className="dl-arrow__pixels" aria-hidden="true">
          <span style={{ background: shade(p.a) }} />
          <span style={{ background: shade(p.b) }} />
        </div>
        <p className="dl-arrow__cap">The same point as a two-pixel picture</p>
        <dl className="dl-read">
          <div>
            <dt>Vector</dt>
            <dd>
              [{fmt(p.a)}, {fmt(p.b)}]
            </dd>
          </div>
          <div>
            <dt style={{ color: palette.accent }}>Length</dt>
            <dd>{fmt(len)}</dd>
            <dd className="dl-read__what">how bright, overall</dd>
          </div>
          <div>
            <dt style={{ color: palette.q }}>Direction</dt>
            <dd>{Math.round(ang)}°</dd>
            <dd className="dl-read__what">which pixel is the brighter one</dd>
          </div>
        </dl>
      </div>
      <div className="dl-arrow__sliders">
        <Slider label="Pixel 1" value={p.a} min={0} max={1} step={0.01} onChange={(a) => setP({ ...p, a })} format={fmt} />
        <Slider label="Pixel 2" value={p.b} min={0} max={1} step={0.01} onChange={(b) => setP({ ...p, b })} format={fmt} />
      </div>
    </div>
  )
}

/** The 7, dimmed (multiply every number) and shifted (add to every number). */
export function DimSeven() {
  const [k, setK] = useState(1)
  const [c, setC] = useState(0)
  const v = SEVEN.map((x) => clamp01(x * k + c))
  const len = norm(v)
  const cos = cosine(v, SEVEN)
  const angle = deg(Math.acos(Math.min(1, cos)))
  const same = angle < 0.05
  return (
    <div className="dl-dim">
      <div className="dl-dim__pic">
        <Pix values={v} label={`The 7 with every number multiplied by ${fmt(k)} and ${fmt(c)} added`} />
      </div>
      <div className="dl-dim__side">
        <Slider label="Multiply every number by" value={k} min={0.2} max={1} step={0.05} onChange={setK} format={fmt} />
        <Slider label="Add to every number" value={c} min={0} max={0.3} step={0.02} onChange={setC} format={fmt} />
        <dl className="dl-read">
          <div>
            <dt style={{ color: palette.accent }}>Length</dt>
            <dd>{fmt(len, 2)}</dd>
            <dd className="dl-read__what">the 7 as first shown: {fmt(norm(SEVEN), 2)}</dd>
          </div>
          <div>
            <dt style={{ color: palette.q }}>Direction</dt>
            <dd>{same ? 'unchanged' : `${angle.toFixed(1)}° away`}</dd>
            <dd className="dl-read__what">angle to the original 7</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
