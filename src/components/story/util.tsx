'use client'

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'

/** True when the reader asked for reduced motion. False on the server. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )
}

const noopSubscribe = () => () => {}

/** False on the server and during hydration, true once the page is interactive. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

/**
 * Tiny inline formatter for strings in question props, so authors can write
 * prompt="Which word should *it* pull from?" without JSX.
 * Supports *em*, **strong** and `code`. Anything that is not a string is returned as is.
 */
export function inline(content: React.ReactNode): React.ReactNode {
  if (typeof content !== 'string') return content
  const out: React.ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(content))) {
    if (m.index > last) out.push(content.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith('**')) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('*')) out.push(<em key={i++}>{tok.slice(1, -1)}</em>)
    else out.push(<code key={i++}>{tok.slice(1, -1)}</code>)
    last = m.index + tok.length
  }
  if (last < content.length) out.push(content.slice(last))
  return out.length === 1 ? out[0] : out
}

/** Plain text of a prop that may be a string or nodes, for aria labels. */
export function plain(content: React.ReactNode): string {
  if (typeof content === 'string') return content.replace(/[*`]/g, '')
  if (typeof content === 'number') return String(content)
  if (Array.isArray(content)) return content.map(plain).join('')
  if (React.isValidElement(content))
    return plain((content.props as { children?: React.ReactNode }).children)
  return ''
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

/**
 * Width of an element in pixels (`fallback` until it is measured, and on the
 * server), so an SVG chart can be drawn at its real size with text that does
 * not shrink. Usage: const [ref, width] = useWidth<HTMLDivElement>(560)
 */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = () => setW(Math.max(220, Math.round(el.getBoundingClientRect().width)))
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}
