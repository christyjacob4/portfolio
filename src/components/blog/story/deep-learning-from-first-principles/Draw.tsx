'use client'

// The close: the trained network, running in the page. Draw a digit (or pick a
// test image) and watch the real forward pass: 784 numbers in, 10 scores out.
// The weights are loaded only when this figure is on the page.

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Pix } from './Pix'
import { DIGITS, fmt, GALLERY, GALLERY_LABELS, SEVEN, softmax } from './example'

type Net = {
  w1: Int8Array
  s1: number[]
  b1: number[]
  w2: Int8Array
  s2: number[]
  b2: number[]
  acc: number
}

function b64ToInt8(s: string) {
  const bin = atob(s)
  const out = new Int8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = (bin.charCodeAt(i) << 24) >> 24
  return out
}

function forward(net: Net, x: number[]) {
  const hidden = new Array<number>(128)
  for (let j = 0; j < 128; j++) {
    let s = 0
    const o = j * 784
    for (let i = 0; i < 784; i++) if (x[i] !== 0) s += net.w1[o + i] * x[i]
    hidden[j] = Math.max(0, s * net.s1[j] + net.b1[j])
  }
  const logits = new Array<number>(10)
  for (let k = 0; k < 10; k++) {
    let s = 0
    const o = k * 128
    for (let j = 0; j < 128; j++) s += net.w2[o + j] * hidden[j]
    logits[k] = s * net.s2[k] + net.b2[k]
  }
  return { hidden, logits, probs: softmax(logits) }
}

/** Crop to the ink, scale to fit 20 by 20, and centre by centre of mass, as MNIST was prepared. */
function preprocess(canvas: HTMLCanvasElement): number[] | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const { width: w, height: h } = canvas
  const data = ctx.getImageData(0, 0, w, h).data
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4] > 40) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
  if (maxX < 0) return null
  const bw = maxX - minX + 1
  const bh = maxY - minY + 1
  const k = 20 / Math.max(bw, bh)
  const off = document.createElement('canvas')
  off.width = 28
  off.height = 28
  const o = off.getContext('2d')!
  o.fillStyle = '#000'
  o.fillRect(0, 0, 28, 28)
  o.imageSmoothingEnabled = true
  o.imageSmoothingQuality = 'high'
  o.drawImage(canvas, minX, minY, bw, bh, (28 - bw * k) / 2, (28 - bh * k) / 2, bw * k, bh * k)
  const px = o.getImageData(0, 0, 28, 28).data
  const a = Array.from({ length: 784 }, (_, i) => px[i * 4] / 255)
  let m = 0
  let cx = 0
  let cy = 0
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 28; x++) {
      const v = a[y * 28 + x]
      m += v
      cx += v * x
      cy += v * y
    }
  if (m === 0) return null
  const dx = Math.round(13.5 - cx / m)
  const dy = Math.round(13.5 - cy / m)
  const out = new Array<number>(784).fill(0)
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 28; x++) {
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && nx < 28 && ny >= 0 && ny < 28) out[ny * 28 + nx] = a[y * 28 + x]
    }
  return out
}

const PAD = 224

export function DrawDigit() {
  const [net, setNet] = useState<Net | null>(null)
  const [input, setInput] = useState<number[]>(SEVEN)
  const [source, setSource] = useState<'test' | 'drawn'>('test')
  const [sel, setSel] = useState(7)
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let live = true
    import('./data-weights').then((m) => {
      if (!live) return
      setNet({
        w1: b64ToInt8(m.W1_Q),
        s1: m.W1_SCALE,
        b1: m.B1,
        w2: b64ToInt8(m.W2_Q),
        s2: m.W2_SCALE,
        b2: m.B2,
        acc: m.QUANTISED_ACCURACY,
      })
    })
    return () => {
      live = false
    }
  }, [])

  const clearPad = useCallback(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (c && ctx) {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, c.width, c.height)
    }
  }, [])
  useEffect(() => clearPad(), [clearPad])

  function pos(e: React.PointerEvent) {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * PAD, y: ((e.clientY - r.top) / r.height) * PAD }
  }
  function down(e: React.PointerEvent) {
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    if (source !== 'drawn') clearPad()
    const p = pos(e)
    last.current = p
    stroke(p, p)
    setSource('drawn')
  }
  function stroke(a: { x: number; y: number }, b: { x: number; y: number }) {
    const ctx = canvas.current!.getContext('2d')!
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 15
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  function move(e: React.PointerEvent) {
    if (!last.current) return
    const p = pos(e)
    stroke(last.current, p)
    last.current = p
  }
  function up() {
    if (!last.current) return
    last.current = null
    const px = preprocess(canvas.current!)
    if (px) setInput(px)
  }
  function pick(i: number) {
    clearPad()
    setInput(GALLERY[i])
    setSource('test')
    setSel(i)
  }

  const out = net ? forward(net, input) : null
  const best = out ? out.probs.indexOf(Math.max(...out.probs)) : -1
  return (
    <div className="dl-draw">
      <div className="dl-draw__pad">
        <canvas
          ref={canvas}
          width={PAD}
          height={PAD}
          className="dl-draw__canvas"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label="A drawing pad. Draw a digit with a finger or a mouse. The test images below can be used instead."
        />
        <p className="dl-draw__hint">{source === 'drawn' ? 'Draw again to start over' : 'Draw a digit here'}</p>
        <button type="button" className="sb-btn sb-btn--quiet" onClick={() => pick(7)}>
          Clear
        </button>
      </div>
      <div className="dl-draw__sees">
        <Pix values={input} label="The 784 numbers the network is given" />
        <p>
          What the network is given: <b>784</b> numbers
        </p>
      </div>
      <div className="dl-draw__out" aria-live="polite">
        {out ? (
          <>
            <p className="dl-draw__guess">
              It says <b>{DIGITS[best]}</b>
              <span> with {(out.probs[best] * 100).toFixed(out.probs[best] > 0.995 ? 1 : 0)}% sure</span>
            </p>
            <ul className="dl-belief__list">
              {out.probs.map((v, i) => (
                <li key={i} className={cx(i === best && 'is-best')}>
                  <span className="dl-belief__d">{DIGITS[i]}</span>
                  <span className="dl-belief__raw">{fmt(out.logits[i], 1)}</span>
                  <span className="dl-belief__track">
                    <span style={{ width: `${Math.max(0.5, v * 100)}%`, background: i === best ? palette.accent : 'rgba(196,192,186,0.45)' }} />
                  </span>
                  <span className="dl-belief__p">{v >= 0.001 ? (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%' : '<0.1%'}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="dl-draw__guess">Loading the trained weights…</p>
        )}
      </div>
      <div className="dl-draw__gallery" role="group" aria-label="Or use a test image">
        <span className="dl-draw__glabel">Or a test image</span>
        {GALLERY.map((g, i) => (
          <button
            key={i}
            type="button"
            className={cx('dl-draw__thumb', source === 'test' && sel === i && 'is-on')}
            onClick={() => pick(i)}
            aria-label={`Test image of a ${GALLERY_LABELS[i]}`}
            aria-pressed={source === 'test' && sel === i}
          >
            <Pix values={g} box={false} />
          </button>
        ))}
      </div>
    </div>
  )
}
