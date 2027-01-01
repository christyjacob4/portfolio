// The running example for "Deep Learning from First Principles".
//
// One handwritten 7 (test image 34 of MNIST) and one network: 784 inputs,
// 128 hidden units, 10 outputs, 101,770 numbers, trained with plain SGD.
// Everything the figures show about them was computed by train_digits.py on a
// real run, and lives in the generated data-*.ts files. This module decodes
// that data and holds the small made-up examples (the tiny 2-3-2 network, XOR)
// so the prose and every figure read the same numbers.

import {
  GALLERY_LABELS,
  GALLERY_PIXELS,
  MEAN_BIAS_ACCURACY,
  MEAN_DOT_ACCURACY,
  MEAN_TEMPLATES,
  ONE_PIXELS,
  SEVEN_PIXELS,
  SEVEN_TRAINED,
  SEVEN_UNTRAINED,
  TEMPLATE7,
  TWO_PIXELS,
  UPRIGHT_PIXELS,
} from './data-core'

export { rng, normals } from '@/components/story/seeded'

export const SIDE = 28
export const N_PIXELS = SIDE * SIDE

/** 2 hex characters per pixel, 0 to 255, returned as brightness in [0, 1]. */
export function decodePixels(hex: string): number[] {
  const out: number[] = []
  for (let i = 0; i < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16) / 255)
  return out
}

export const SEVEN = decodePixels(SEVEN_PIXELS)
export const UPRIGHT = decodePixels(UPRIGHT_PIXELS)
export const ONE = decodePixels(ONE_PIXELS)
export const TWO = decodePixels(TWO_PIXELS)
export const GALLERY = GALLERY_PIXELS.map(decodePixels)
export { GALLERY_LABELS }

/** The hand-drawn template for a 7: +1 on the stroke, 0 near it, -1 far from it. */
export const TEMPLATE_7 = TEMPLATE7.split('').map((c) => Number(c) - 1)

/** Ten templates, one per digit: the average of the 6,000 or so training images of that digit. */
export const MEANS = MEAN_TEMPLATES.map(decodePixels)
export const MEAN_ACC_PLAIN = MEAN_DOT_ACCURACY
export const MEAN_ACC_BIAS = MEAN_BIAS_ACCURACY

/** The four images in the template lineup. */
export const LINEUP = [
  { id: 'seven', name: 'neat 7', pixels: SEVEN },
  { id: 'two', name: 'a 2', pixels: TWO },
  { id: 'one', name: 'a 1', pixels: ONE },
  { id: 'upright', name: 'upright 7', pixels: UPRIGHT },
] as const

export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)
export const norm = (a: number[]) => Math.sqrt(dot(a, a))
export const cosine = (a: number[], b: number[]) => {
  const d = norm(a) * norm(b)
  return d === 0 ? 0 : dot(a, b) / d
}
export const relu = (x: number) => Math.max(0, x)

export function softmax(xs: number[], t = 1): number[] {
  const m = Math.max(...xs)
  const e = xs.map((x) => Math.exp((x - m) / t))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

export const fmt = (x: number, digits = 2) => {
  const s = x.toFixed(digits)
  return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−')
}
/** Number with a real minus sign and thousands separators. */
export const nice = (x: number, digits = 0) =>
  x.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−')

/** Scores of the 7 against the ten average templates (plain dot product) and with a handicap. */
export const SEVEN_VS_MEANS = MEANS.map((m) => dot(SEVEN, m))
export const MEAN_HANDICAP = MEANS.map((m) => -0.5 * dot(m, m))

// ---------------------------------------------------------------------------
// The real network, on the real 7 (hidden activations and raw scores)
// ---------------------------------------------------------------------------

export const SEVEN_NET = {
  trained: SEVEN_TRAINED,
  untrained: SEVEN_UNTRAINED,
}
export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

export const N_IN = 784
export const N_HID = 128
export const N_OUT = 10
export const PARAMS = N_IN * N_HID + N_HID + N_HID * N_OUT + N_OUT // 101,770

// ---------------------------------------------------------------------------
// The tiny network of the old post: 2 inputs, 3 hidden units, 2 outputs
// ---------------------------------------------------------------------------

export const TINY = {
  x: [1.0, 0.5],
  w1: [
    [0.5, -0.3],
    [0.2, 0.8],
    [-0.4, 0.6],
  ],
  b1: [0.1, -0.1, 0.2],
  w2: [
    [0.7, -0.2, 0.5],
    [-0.3, 0.9, 0.1],
  ],
  b2: [0.0, 0.1],
}
export function tinyForward() {
  const z1 = TINY.w1.map((row, i) => dot(row, TINY.x) + TINY.b1[i])
  const h1 = z1.map(relu)
  const z2 = TINY.w2.map((row, i) => dot(row, h1) + TINY.b2[i])
  return { z1, h1, z2 }
}

// ---------------------------------------------------------------------------
// XOR
// ---------------------------------------------------------------------------

export const XOR_POINTS = [
  { x: 0, y: 0, label: 0 },
  { x: 1, y: 1, label: 0 },
  { x: 0, y: 1, label: 1 },
  { x: 1, y: 0, label: 1 },
] as const

// ---------------------------------------------------------------------------
// One-weight descent and the small chain used for backpropagation
// ---------------------------------------------------------------------------

/** One neuron: z = w x + b, h = relu(z), loss = (h - target)^2. */
export const CHAIN = { x: 2, w: 0.5, b: 0.1, target: 2 }
export function chain(w = CHAIN.w) {
  const z = w * CHAIN.x + CHAIN.b
  const h = relu(z)
  const loss = (h - CHAIN.target) ** 2
  return { z, h, loss, dLdh: 2 * (h - CHAIN.target), dhdz: z > 0 ? 1 : 0, dzdw: CHAIN.x }
}
