// Small deterministic random numbers for figures that compute with made-up
// data. Figures are server-rendered, so Math.random() would make the server and
// the browser disagree; these give the same numbers in both.

export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard normal samples from a seeded generator (Box-Muller). */
export function normals(seed: number, n: number): number[] {
  const r = rng(seed)
  const out: number[] = []
  while (out.length < n) {
    const u = Math.max(1e-9, r())
    const v = r()
    const m = Math.sqrt(-2 * Math.log(u))
    out.push(m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v))
  }
  return out.slice(0, n)
}
