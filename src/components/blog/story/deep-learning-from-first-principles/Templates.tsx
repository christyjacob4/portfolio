'use client'

// Act 2: one number for "how alike": a template laid over an image, and the
// angle between two arrows.

import React, { useRef, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { Pix } from './Pix'
import { dot, fmt, LINEUP, TEMPLATE_7 } from './example'

const score7 = (px: number[]) => dot(px, TEMPLATE_7)

const products = (px: number[]) => px.map((v, i) => v * TEMPLATE_7[i])

/** Which image does the hand-drawn template like best? Works inside a <Pick>. */
export function TemplateLineup() {
  const pick = usePick()
  const show = !pick || pick.resolved
  const max = Math.max(...LINEUP.map((l) => Math.abs(score7(l.pixels))))
  return (
    <div className="dl-cq">
    <div className="dl-lineup">
      <div className="dl-lineup__tpl">
        <Pix values={TEMPLATE_7} mode="signed" neg={0.4} label="The template for a 7, drawn by hand" />
        <p>
          The template
          <span>drawn by hand</span>
        </p>
      </div>
      <div className="dl-lineup__imgs" role="group" aria-label="Four test images">
        {LINEUP.map((l) => {
          const s = score7(l.pixels)
          const selected = pick?.selected.includes(l.id)
          const wrong = pick?.wrong.includes(l.id)
          const isAnswer = pick?.resolved && pick.answer.includes(l.id)
          const inner = (
            <>
              <Pix values={l.pixels} label={l.name} />
              <span className="dl-lineup__name">{l.name}</span>
              <span className="dl-lineup__score">
                {show ? (
                  <>
                    <span
                      className="dl-lineup__bar"
                      style={{
                        width: `${Math.max(2, (Math.abs(s) / max) * 100)}%`,
                        background: s < 0 ? palette.k : palette.accent,
                      }}
                    />
                    <b>{s < 0 ? '−' + fmt(-s, 1) : fmt(s, 1)}</b>
                  </>
                ) : (
                  <b>?</b>
                )}
              </span>
            </>
          )
          return pick && !pick.resolved ? (
            <button
              key={l.id}
              type="button"
              className={cx('dl-lineup__item', selected && 'is-selected', wrong && 'is-wrong')}
              onClick={() => pick.pick(l.id)}
              disabled={wrong}
              aria-label={`Pick the ${l.name}`}
            >
              {inner}
            </button>
          ) : (
            <div key={l.id} className={cx('dl-lineup__item', isAnswer && 'is-answer')}>
              {inner}
            </div>
          )
        })}
      </div>
    </div>
    </div>
  )
}

/** The template laid over one image, pixel by pixel, and the sum. */
export function TemplateMatch() {
  const [sel, setSel] = useState<string>('seven')
  const item = LINEUP.find((l) => l.id === sel)!
  const prod = products(item.pixels)
  const pos = prod.reduce((s, v) => s + Math.max(0, v), 0)
  const neg = prod.reduce((s, v) => s + Math.min(0, v), 0)
  return (
    <div className="dl-match">
      <div className="dl-match__tabs" role="radiogroup" aria-label="Choose an image">
        {LINEUP.map((l) => (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={l.id === sel}
            className={cx('dl-match__tab', l.id === sel && 'is-on')}
            onClick={() => setSel(l.id)}
          >
            <Pix values={l.pixels} box={false} />
            <span>{l.name}</span>
          </button>
        ))}
      </div>
      <div className="dl-match__row">
        <figure>
          <Pix values={item.pixels} label={`Image: ${item.name}`} />
          <figcaption>image</figcaption>
        </figure>
        <span className="dl-op" aria-hidden="true">
          ×
        </span>
        <figure>
          <Pix values={TEMPLATE_7} mode="signed" neg={0.4} label="Template for 7" />
          <figcaption>template</figcaption>
        </figure>
        <span className="dl-op" aria-hidden="true">
          =
        </span>
        <figure>
          <Pix values={prod} mode="signed" label="Pixel-by-pixel products" />
          <figcaption>products</figcaption>
        </figure>
      </div>
      <p className="dl-match__sum">
        <span className="dl-match__eq">
          <span style={{ color: palette.q }}>+{fmt(pos, 1)}</span> from ink on the template’s stroke,{' '}
          <span style={{ color: palette.k }}>{neg < -0.05 ? '−' + fmt(-neg, 1) : '0'}</span> from ink where a 7 should be empty
        </span>
        <span className="dl-match__total">
          Score <b>{fmt(pos + neg, 1)}</b>
        </span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Two arrows, their angle and their dot product
// ---------------------------------------------------------------------------

const A = { x: 2, y: 1 }
const R = 5 // plot half-width in vector units
const CAP = 4.8

export function AngleLab() {
  const [b, setB] = useState({ x: 1, y: 2 })
  const svg = useRef<SVGSVGElement>(null)
  const la = Math.hypot(A.x, A.y)
  const lb = Math.hypot(b.x, b.y)
  const d = A.x * b.x + A.y * b.y
  const cos = lb === 0 ? 0 : d / (la * lb)
  const t = d / (la * la)
  const S = 100
  const k = (S / 2 - 4) / R
  const X = (x: number) => S / 2 + x * k
  const Y = (y: number) => S / 2 - y * k

  function move(e: React.PointerEvent) {
    const r = svg.current!.getBoundingClientRect()
    const x = (((e.clientX - r.left) / r.width) * S - S / 2) / k
    const y = (-((e.clientY - r.top) / r.height) * S + S / 2) / k
    const rx = Math.round(x * 10) / 10
    const ry = Math.round(y * 10) / 10
    const m = Math.hypot(rx, ry)
    const cap = CAP
    setB(m > cap ? { x: (rx / m) * cap, y: (ry / m) * cap } : { x: rx, y: ry })
  }
  const ang = (Math.atan2(b.y, b.x) * 180) / Math.PI
  const aAng = (Math.atan2(A.y, A.x) * 180) / Math.PI
  const theta = lb === 0 ? 0 : (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
  const arrow = (x: number, y: number, color: string, w = 1.6) => {
    const l = Math.hypot(x, y) || 1
    const ux = x / l
    const uy = y / l
    const hx = X(x)
    const hy = Y(y)
    const s = 3
    return (
      <>
        <line x1={X(0)} y1={Y(0)} x2={hx - ux * s * 0.8} y2={hy + uy * s * 0.8} stroke={color} strokeWidth={w} />
        <path
          d={`M${hx} ${hy} L${hx - ux * s - uy * s * 0.5} ${hy + uy * s - ux * s * 0.5} L${hx - ux * s + uy * s * 0.5} ${hy + uy * s + ux * s * 0.5}Z`}
          fill={color}
        />
      </>
    )
  }
  const setPolar = (len: number, angDeg: number) => {
    const r = (angDeg * Math.PI) / 180
    setB({ x: Math.round(len * Math.cos(r) * 100) / 100, y: Math.round(len * Math.sin(r) * 100) / 100 })
  }
  return (
    <div className="dl-angle">
      <div className="dl-angle__plot">
        <svg
          ref={svg}
          viewBox={`0 0 ${S} ${S}`}
          className="dl-angle__svg"
          onPointerDown={(e) => {
            ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
            move(e)
          }}
          onPointerMove={(e) => {
            if (e.buttons) move(e)
          }}
          role="img"
          aria-label={`Two arrows. a is [2, 1]. b is [${fmt(b.x, 1)}, ${fmt(b.y, 1)}]. The angle between them is ${Math.round(theta)} degrees and their dot product is ${fmt(d, 1)}.`}
        >
          <line x1="2" y1={S / 2} x2={S - 2} y2={S / 2} stroke={palette.rule} />
          <line x1={S / 2} y1="2" x2={S / 2} y2={S - 2} stroke={palette.rule} />
          {/* how far b reaches along a */}
          <line x1={X(b.x)} y1={Y(b.y)} x2={X(t * A.x)} y2={Y(t * A.y)} stroke={palette.muted} strokeDasharray="2 2" strokeWidth="0.8" />
          <line x1={X(0)} y1={Y(0)} x2={X(t * A.x)} y2={Y(t * A.y)} stroke={palette.accent} strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
          {arrow(A.x, A.y, palette.k)}
          {arrow(b.x, b.y, palette.ink)}
          <circle cx={X(b.x)} cy={Y(b.y)} r="14" fill="transparent" style={{ cursor: 'grab', touchAction: 'none' }} />
        </svg>
        <p className="dl-legend">
          <span style={{ ['--c' as string]: palette.k }}>a, fixed</span>
          <span style={{ ['--c' as string]: palette.ink }}>b, drag its tip</span>
          <span style={{ ['--c' as string]: palette.accent }}>how far b reaches along a</span>
        </p>
      </div>
      <div className="dl-angle__side">
        <dl className="dl-read dl-read--tight">
          <div>
            <dt>Add up the products</dt>
            <dd className="dl-read__sum">
              2 × {fmt(b.x, 1)} + 1 × {fmt(b.y, 1)} = <b>{fmt(d, 2)}</b>
            </dd>
          </div>
          <div>
            <dt>Lengths and angle</dt>
            <dd className="dl-read__sum">
              {fmt(la, 2)} × {fmt(lb, 2)} × cos {Math.round(theta)}° = <b>{fmt(la * lb * cos, 2)}</b>
            </dd>
          </div>
          <div>
            <dt style={{ color: palette.accent }}>Cosine (length left out)</dt>
            <dd className="dl-read__sum">
              <b>{fmt(cos, 2)}</b>
            </dd>
          </div>
        </dl>
        <Slider label="Length of b" value={Math.round(lb * 100) / 100} min={0} max={CAP} step={0.1} onChange={(v) => setPolar(v, ang)} format={(v) => fmt(v, 1)} />
        <Slider label="Direction of b" value={Math.round(ang)} min={-180} max={180} step={1} onChange={(v) => setPolar(lb || 0.1, v)} format={(v) => `${v}°`} />
        <div className="dl-arrow__btns">
          <button type="button" className="sb-btn sb-btn--quiet" onClick={() => setB({ x: b.x * 2, y: b.y * 2 })} disabled={lb * 2 > CAP}>
            Double the length of b
          </button>
          <button type="button" className="sb-btn sb-btn--quiet" onClick={() => setB({ x: 1, y: 2 })}>
            Reset
          </button>
        </div>
        <p className="dl-angle__aang">a points {Math.round(aAng)}° up from the right.</p>
      </div>
    </div>
  )
}
