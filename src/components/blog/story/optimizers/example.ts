// The running example for "Optimizers".
//
// 1. A long narrow valley: L(x, y) = 1/2 (1 x^2 + 100 y^2). It is 100 times steeper
//    across (y) than along (x). Three optimizers run on it from the same start. The
//    arithmetic is done live in the page, so the prose and every figure read the same
//    numbers. It is an illustration of the idea, not the real loss surface of the digit
//    network.
// 2. The digit network of "Deep Learning from First Principles" (784-128-10, 101,770
//    numbers, batch 64, 5 epochs, the same starting weights), trained for real with each
//    optimizer by train_optimizers.py. Those results live in data-runs.ts.

export { rng, normals } from '@/components/story/seeded'

// ---------------------------------------------------------------------------
// The valley
// ---------------------------------------------------------------------------

export const CURV_ALONG = 1
export const CURV_ACROSS = 100
export const START: [number, number] = [-7, 0.9]
export const STEPS = 100
/** The picture draws the across direction this many times taller than it is, so the valley can be seen. */
export const Y_STRETCH = 3
export const X_RANGE = 8.5

export const loss = (x: number, y: number, a = CURV_ALONG, b = CURV_ACROSS) => 0.5 * (a * x * x + b * y * y)
export type Pt = [number, number]

/** Plain gradient descent: w = w - eta * gradient. */
export function simSGD(eta: number, n = STEPS, s: Pt = START, b = CURV_ACROSS): Pt[] {
  let [x, y] = s
  const p: Pt[] = [[x, y]]
  for (let i = 0; i < n; i++) {
    x -= eta * CURV_ALONG * x
    y -= eta * b * y
    p.push([x, y])
    if (Math.abs(x) > 1e6 || Math.abs(y) > 1e6) break
  }
  return p
}

/** Momentum, in the form PyTorch uses: v = beta v + g ; w = w - eta v. */
export function simMomentum(eta: number, beta: number, n = STEPS, s: Pt = START): Pt[] {
  let [x, y] = s
  let vx = 0
  let vy = 0
  const p: Pt[] = [[x, y]]
  for (let i = 0; i < n; i++) {
    vx = beta * vx + CURV_ALONG * x
    vy = beta * vy + CURV_ACROSS * y
    x -= eta * vx
    y -= eta * vy
    p.push([x, y])
    if (Math.abs(x) > 1e6 || Math.abs(y) > 1e6) break
  }
  return p
}

export interface AdamState {
  t: number
  g: Pt
  m: Pt
  v: Pt
  mhat: Pt
  vhat: Pt
  step: Pt
}

/** Adam with the usual defaults. Returns the path and the inside of every step. */
export function simAdam(eta: number, n = STEPS, s: Pt = START, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
  let [x, y] = s
  let mx = 0, my = 0, vx = 0, vy = 0
  const path: Pt[] = [[x, y]]
  const states: AdamState[] = []
  for (let t = 1; t <= n; t++) {
    const gx = CURV_ALONG * x
    const gy = CURV_ACROSS * y
    mx = b1 * mx + (1 - b1) * gx
    my = b1 * my + (1 - b1) * gy
    vx = b2 * vx + (1 - b2) * gx * gx
    vy = b2 * vy + (1 - b2) * gy * gy
    const mhx = mx / (1 - b1 ** t), mhy = my / (1 - b1 ** t)
    const vhx = vx / (1 - b2 ** t), vhy = vy / (1 - b2 ** t)
    const dx = (eta * mhx) / (Math.sqrt(vhx) + eps)
    const dy = (eta * mhy) / (Math.sqrt(vhy) + eps)
    x -= dx
    y -= dy
    path.push([x, y])
    states.push({ t, g: [gx, gy], m: [mx, my], v: [vx, vy], mhat: [mhx, mhy], vhat: [vhx, vhy], step: [dx, dy] })
  }
  return { path, states }
}

export const lossAt = (p: Pt) => loss(p[0], p[1])

/** Best plain-SGD step size and steps to get the distance along the valley down to 1%, for a bowl with curvatures 1 and b. */
export function bestSGD(b: number) {
  const eta = 2 / (1 + b)
  const rho = (b - 1) / (b + 1)
  const steps = rho <= 0 ? 1 : Math.log(0.01) / Math.log(rho)
  return { eta, rho, steps }
}

// ---------------------------------------------------------------------------
// Hand example for momentum (Act 2)
// ---------------------------------------------------------------------------

export const HAND_ACROSS = [1, -1, 1]
export const HAND_ALONG = [0.1, 0.1, 0.1]

/** Velocities v_t = beta v_{t-1} + g_t for a list of gradients. */
export function velocities(g: number[], beta: number) {
  const out: number[] = []
  let v = 0
  for (const x of g) {
    v = beta * v + x
    out.push(v)
  }
  return out
}

// ---------------------------------------------------------------------------
// Adam's first steps with a constant gradient of 1 (Act 3), and the wake-up case (edge)
// ---------------------------------------------------------------------------

/** Step size (in units of the learning rate) for a gradient list, with or without bias correction. */
export function adamSteps(grads: number[], correct: boolean, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
  let m = 0, v = 0
  return grads.map((g, i) => {
    const t = i + 1
    m = b1 * m + (1 - b1) * g
    v = b2 * v + (1 - b2) * g * g
    const mh = correct ? m / (1 - b1 ** t) : m
    const vh = correct ? v / (1 - b2 ** t) : v
    return { m, v, mh, vh, step: mh / (Math.sqrt(vh) + eps) }
  })
}

// ---------------------------------------------------------------------------
// Schedules (Act 6 and 7)
// ---------------------------------------------------------------------------

export const cosineAt = (t: number, total: number) => 0.5 * (1 + Math.cos((Math.PI * t) / total))
/** Linear warm-up to 1 over `warm` steps, then cosine down to `floor` (a fraction of the peak). */
export function warmCosine(t: number, total: number, warm: number, floor = 0) {
  if (t < warm) return (t + 1) / warm
  const c = cosineAt(t - warm, total - warm)
  return floor + (1 - floor) * c
}

export const fmt = (v: number, d = 2) => v.toFixed(d)
