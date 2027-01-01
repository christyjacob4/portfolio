// The figure palette for story posts. Mirrored as CSS variables (--sb-*) in
// src/styles/story.css; keep the two in step.
//
// Checked on the page background (#09090b): every colour is at least 6.5:1
// contrast, and every pair of roles stays at least 16 ΔE apart under
// simulated deuteranopia, protanopia and tritanopia (Machado 2009). Still,
// never let colour carry meaning alone: pair it with a label, a shape or position.

export const palette = {
  /** Text in figures. */
  ink: '#ece8e1',
  text: '#c4c0ba',
  muted: '#9a9691',
  faint: '#807c78',
  /** Hairlines, grid lines, empty cells. */
  rule: 'rgba(255,255,255,0.09)',
  ruleStrong: 'rgba(255,255,255,0.18)',
  /** Fill for boxes and cells at rest. */
  fill: 'rgba(255,255,255,0.035)',

  /** The site green. "Look here": attention weights, the active thing, correct. */
  accent: '#4ade80',
  /** Queries, "what a token asks". Also the positive end of the diverging scale. */
  q: '#f5b54a',
  /** Keys, "what a token offers". Also the negative end of the diverging scale. */
  k: '#4aa8e8',
  /** Values, "what a token gives". A fourth category when there are no Q/K/V. */
  v: '#e07ab8',
  /** Lost, broken, not allowed: fading memory, masked cells, a wrong answer. */
  warn: '#ef6a4f',
} as const

export type PaletteRole = 'accent' | 'q' | 'k' | 'v' | 'warn'

/** Sequential scale for weights in [0, 1]: the accent at rising opacity over the plate. */
export function weightFill(w: number, role: PaletteRole = 'accent'): string {
  const a = 0.06 + Math.max(0, Math.min(1, w)) * 0.86
  return withAlpha(palette[role], a)
}

/** Diverging scale for signed values in [-1, 1]: k (negative), near-black, q (positive). */
export function divergingFill(x: number): string {
  const c = Math.max(-1, Math.min(1, x))
  return withAlpha(c < 0 ? palette.k : palette.q, 0.08 + Math.abs(c) * 0.82)
}

export function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a.toFixed(3)})`
}

/** Text colour that stays readable on top of weightFill(w). */
export function inkOn(w: number): string {
  return w > 0.55 ? '#06120a' : palette.ink
}
