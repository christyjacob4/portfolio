// Byte pair encoding (Sennrich et al., 2016) on a tiny corpus, small enough to
// follow by eye. The learning and the cutting are the real algorithm.

/** Made-up word counts, in the style of the paper's own toy example. */
export const CORPUS: Record<string, number> = { low: 5, lower: 2, newest: 6, widest: 3 }

export type Merge = { a: string; b: string; count: number }

/** Learn the first `n` merges: repeatedly join the most frequent neighbouring pair. */
export function learn(corpus: Record<string, number>, n: number): { merges: Merge[]; split: Record<string, string[]> } {
  const words = Object.entries(corpus).map(([w, c]) => ({ w, c, sym: [...w] }))
  const merges: Merge[] = []
  for (let m = 0; m < n; m++) {
    const counts = new Map<string, number>()
    for (const { sym, c } of words) {
      for (let i = 0; i < sym.length - 1; i++) {
        const k = `${sym[i]} ${sym[i + 1]}`
        counts.set(k, (counts.get(k) ?? 0) + c)
      }
    }
    let best: string | null = null
    let bestCount = 0
    for (const [k, v] of counts) {
      if (v > bestCount) {
        best = k
        bestCount = v
      }
    }
    if (!best) break
    const [a, b] = best.split(' ')
    merges.push({ a, b, count: bestCount })
    for (const w of words) {
      const out: string[] = []
      for (let i = 0; i < w.sym.length; i++) {
        if (i < w.sym.length - 1 && w.sym[i] === a && w.sym[i + 1] === b) {
          out.push(a + b)
          i++
        } else out.push(w.sym[i])
      }
      w.sym = out
    }
  }
  return { merges, split: Object.fromEntries(words.map((w) => [w.w, w.sym])) }
}

/** Cut any word by replaying the learned merges in order. */
export function cut(word: string, merges: Merge[]): string[] {
  let sym = [...word]
  for (const { a, b } of merges) {
    const out: string[] = []
    for (let i = 0; i < sym.length; i++) {
      if (i < sym.length - 1 && sym[i] === a && sym[i + 1] === b) {
        out.push(a + b)
        i++
      } else out.push(sym[i])
    }
    sym = out
  }
  return sym
}

export const MAX_MERGES = 10
