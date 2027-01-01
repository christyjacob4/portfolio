'use client'

// A wrapper that tells a chart how wide its box is, so the chart can be drawn
// at real pixel size (labels stay 12px) instead of being scaled to fit.

import React, { useEffect, useRef, useState } from 'react'

export function Chart({ className, children }: { className?: string; children: (width: number) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(480)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setW(Math.max(240, Math.round(el.clientWidth)))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className={className} style={{ width: '100%' }}>
      {children(w)}
    </div>
  )
}
