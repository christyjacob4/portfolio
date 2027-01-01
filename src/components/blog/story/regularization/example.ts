// The running example of "Regularization & Stability".
//
// The network of the first post (784 inputs, 128 hidden units, 10 outputs, 101,770 numbers),
// trained on the first 1,000 digits of MNIST so that it can memorise them, and tested on all
// 10,000 test digits. Every measured number comes from train_reg.py (same folder) and lives in
// data.ts; the prose and every figure read it from here, so they cannot disagree.
//
// Colours in this post: what the network studied (its training digits) is blue (k);
// new digits it has never seen (the test digits) are amber (q); a gap, a loss, a signal that
// is lost is red (warn); the remedy, or the thing to look at, is green (accent).

import { DATA } from './data'
export { DATA }

export type ConfigId = 'none' | 'decay' | 'dropout' | 'dropin' | 'both'

export const CONFIG_LABEL: Record<ConfigId, string> = {
  none: 'No remedy',
  decay: 'Weight decay',
  dropout: 'Dropout',
  dropin: 'Dropout, also on the pixels',
  both: 'Weight decay and dropout',
}
export const CONFIG_SHORT: Record<ConfigId, string> = {
  none: 'none',
  decay: 'decay',
  dropout: 'dropout',
  dropin: 'dropout + pixels',
  both: 'decay + dropout',
}

export const N_TRAIN = DATA.META.n_train
export const N_TEST = 10000
export const N_PARAMS = DATA.META.params
export const EPOCHS = DATA.META.epochs
export const N_HIDDEN = 128

/** One epoch of a configuration: [train loss, train accuracy, test loss, test accuracy, weight size]. */
export type EpochRow = readonly [number, number, number, number, number]
export const curve = (id: ConfigId): EpochRow[] => DATA.CURVES[id].mean as unknown as EpochRow[]
export const final = (id: ConfigId) => DATA.CURVES[id].final

/** Mean over 5 runs at the last epoch (100), for each configuration. */
export const RESULTS = (Object.keys(CONFIG_LABEL) as ConfigId[]).map((id) => ({ id, label: CONFIG_LABEL[id], ...final(id) }))

/** The epoch where the test loss of the unregularised run is lowest. */
export const TURN_EPOCH = DATA.CURVES.none.final.best_epoch

/** The digit every figure uses: test image 34, a 7 (the same one as the first post). */
export function decodePixels(hex: string): number[] {
  const out: number[] = []
  for (let i = 0; i < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16) / 255)
  return out
}
export const SEVEN = decodePixels(DATA.SEVEN_PIXELS)

/** Weights of six hidden units as 28 x 28 pictures, in [-1, 1] of the shared scale. */
export function decodeWeights(hex: string): number[] {
  const out: number[] = []
  for (let i = 0; i < hex.length; i += 2) out.push((parseInt(hex.slice(i, i + 2), 16) - 128) / 127)
  return out
}
export const WEIGHT_SCALE = DATA.WEIGHTS.scale

export type NetId = 'none' | 'dropout'
export const NET7 = DATA.NETS7

export const fmt = (x: number, d = 1) => x.toFixed(d)
export const pct = (x: number, d = 1) => `${x.toFixed(d)}%`

/** Softmax of a list of scores. */
export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs)
  const e = xs.map((v) => Math.exp(v - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

export const ticksEvery = (lo: number, hi: number, step: number) => {
  const out: number[] = []
  for (let v = lo; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000)
  return out
}
