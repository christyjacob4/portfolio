'use client'

// Figure primitives: the frame and caption, the scroll-stepped sticky figure,
// the button stepper, and small controls figures share.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cx, inline, useHydrated } from './util'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export const ILLUSTRATIVE =
  'Illustrative: the numbers are chosen to show the idea, not read from a trained model.'

export type FigureWidth = 'body' | 'wide' | 'page'

// ---------------------------------------------------------------------------
// Reveal: a figure below the fold fades up once when it scrolls into view.
// Figures already on screen at load never hide, so nothing flashes, and with
// reduced motion nothing moves.
// ---------------------------------------------------------------------------

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight) return
    el.dataset.reveal = 'waiting'
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.reveal = 'shown'
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

function Caption({
  caption,
  illustrative,
}: {
  caption?: React.ReactNode
  illustrative?: boolean | string
}) {
  if (!caption && !illustrative) return null
  const note = illustrative === true ? ILLUSTRATIVE : illustrative || null
  return (
    <figcaption className="sb-caption">
      {caption ? <span>{inline(caption)}</span> : null}
      {note ? <span className="sb-caption__note"> {note}</span> : null}
    </figcaption>
  )
}

/**
 * The frame every figure sits in: a quiet plate, an optional instruction at
 * the top ("Drag the words"), and a caption under it.
 */
export function Figure({
  children,
  caption,
  illustrative,
  width = 'body',
  invite,
  label,
  className,
}: {
  children: React.ReactNode
  /** What the figure shows. A string may use *em*, **strong** and `code`. */
  caption?: React.ReactNode
  /** true adds the standard "illustrative" note to the caption; a string replaces it. */
  illustrative?: boolean | string
  /** 'body' (text column), 'wide' (up to 880px) or 'page' (up to 1000px). */
  width?: FigureWidth
  /** A short instruction shown at the top of the plate: "Drag the slider". */
  invite?: string
  /** Accessible name when there is no caption. */
  label?: string
  className?: string
}) {
  const ref = useReveal<HTMLElement>()
  return (
    <figure
      ref={ref}
      className={cx('sb-figure', `sb-w-${width}`, className)}
      aria-label={label}
    >
      <div className="sb-plate">
        {invite ? <p className="sb-invite">{invite}</p> : null}
        {children}
      </div>
      <Caption caption={caption} illustrative={illustrative} />
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Steps: shared by the scroll-driven <Steps> and the button-driven <Stepper>
// ---------------------------------------------------------------------------

type StepState = { step: number; count: number; source: 'scroll' | 'buttons' | 'none' }
const StepContext = createContext<StepState>({ step: 0, count: 1, source: 'none' })

/**
 * For figures: the current step (0-based) and how many there are. Works the
 * same under <Steps> (scroll) and <Stepper> (buttons). Outside both it
 * returns { step: fallback, count: 1 }.
 */
export function useStep(fallback = 0): StepState {
  const s = useContext(StepContext)
  return s.source === 'none' ? { ...s, step: fallback } : s
}

type StepRegistry = {
  register: (i: number, el: HTMLElement | null) => void
  active: number
  jsReady: boolean
}
const StepRegistryContext = createContext<StepRegistry | null>(null)
const StepIndexContext = createContext(0)

/**
 * A sticky figure beside stepped text. On wide screens the text runs in a
 * narrow column on the left and the figure stays on the right; on phones the
 * figure sticks to the top and the text scrolls under it. The step whose text
 * crosses the activation line drives the figure.
 *
 * Without JavaScript every step is plain text and the figure shows `initial`.
 */
export function Steps({
  figure,
  children,
  caption,
  illustrative,
  initial = 0,
  label,
}: {
  figure: React.ReactNode
  children: React.ReactNode
  caption?: React.ReactNode
  illustrative?: boolean | string
  /** Step the figure shows before JavaScript runs. */
  initial?: number
  label?: string
}) {
  const steps = React.Children.toArray(children).filter(React.isValidElement)
  const count = steps.length
  const [active, setActive] = useState(initial)
  const jsReady = useHydrated()
  const els = useRef<(HTMLElement | null)[]>([])

  const register = useCallback((i: number, el: HTMLElement | null) => {
    els.current[i] = el
  }, [])

  useEffect(() => {
    let raf = 0
    const compute = () => {
      raf = 0
      const vh = window.innerHeight
      // A step becomes active when its text (not its box) reaches this line.
      const line = window.matchMedia('(min-width: 1024px)').matches ? 0.62 : 0.8
      let a = 0
      els.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= vh * line) a = i
      })
      setActive(a)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute)
    }
    compute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <StepRegistryContext.Provider value={{ register, active, jsReady }}>
      <div className="sb-steps sb-w-page" data-js={jsReady ? '' : undefined}>
        <figure className="sb-steps__fig" aria-label={label}>
          <div className="sb-plate">
            <StepContext.Provider value={{ step: active, count, source: 'scroll' }}>
              {figure}
            </StepContext.Provider>
            <div className="sb-steps__count" aria-hidden="true">
              {Array.from({ length: count }, (_, i) => (
                <span key={i} className={i === active ? 'is-on' : i < active ? 'is-past' : ''} />
              ))}
            </div>
          </div>
          <Caption caption={caption} illustrative={illustrative} />
        </figure>
        <div className="sb-steps__text">
          {steps.map((s, i) => (
            <StepIndexContext.Provider key={i} value={i}>
              {s}
            </StepIndexContext.Provider>
          ))}
        </div>
      </div>
    </StepRegistryContext.Provider>
  )
}

/** One step of a <Steps> figure: a short passage (one to three sentences reads best). */
export function Step({ children }: { children: React.ReactNode }) {
  const reg = useContext(StepRegistryContext)
  const i = useContext(StepIndexContext)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    reg?.register(i, ref.current)
    return () => reg?.register(i, null)
  }, [reg, i])
  const isActive = reg?.active === i
  return (
    <div
      className="sb-step"
      data-active={isActive ? '' : undefined}
      aria-current={reg?.jsReady && isActive ? 'step' : undefined}
    >
      <div ref={ref} className="sb-step__inner">
        {children}
      </div>
    </div>
  )
}

/**
 * A figure with its own Back / Next buttons and named steps, for sequences
 * the reader drives at their own pace (or for showing one stage at a time
 * outside the scroll flow).
 */
export function Stepper({
  figure,
  labels,
  caption,
  illustrative,
  width = 'body',
  initial = 0,
  invite,
}: {
  figure: React.ReactNode
  /** A short name for each step; their number sets the step count. */
  labels: string[]
  caption?: React.ReactNode
  illustrative?: boolean | string
  width?: FigureWidth
  initial?: number
  invite?: string
}) {
  const [step, setStep] = useState(initial)
  const count = labels.length
  const id = useId()
  // The step names scroll sideways when they do not all fit: keep the current one in view.
  const labelsRef = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const list = labelsRef.current
    const on = list?.querySelector<HTMLElement>('.sb-stepper__label.is-on')?.parentElement
    if (!list || !on) return
    const left = on.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft + 24 || left + on.offsetWidth > list.scrollLeft + list.clientWidth - 40) {
      list.scrollTo({ left: Math.max(0, left - 24) })
    }
  }, [step])
  return (
    <Figure width={width} caption={caption} illustrative={illustrative} invite={invite}>
      <div className="sb-stepper">
        <div className="sb-stepper__bar" role="group" aria-label="Steps">
          <button
            type="button"
            className="sb-btn sb-btn--quiet sb-btn--icon"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            aria-label="Previous step"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <ol className="sb-stepper__labels" ref={labelsRef}>
            {labels.map((l, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={cx('sb-stepper__label', i === step && 'is-on')}
                  aria-current={i === step ? 'step' : undefined}
                  aria-controls={id}
                  onClick={() => setStep(i)}
                >
                  <span className="sb-stepper__n">{i + 1}</span>
                  <span className="sb-stepper__t">{l}</span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="sb-btn sb-btn--quiet sb-btn--icon"
            onClick={() => setStep((s) => Math.min(count - 1, s + 1))}
            disabled={step === count - 1}
            aria-label="Next step"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <div id={id} aria-live="polite">
          <StepContext.Provider value={{ step, count, source: 'buttons' }}>
            {figure}
          </StepContext.Provider>
        </div>
      </div>
    </Figure>
  )
}

// ---------------------------------------------------------------------------
// Controls for figures
// ---------------------------------------------------------------------------

/** A labelled slider for use inside figures. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v: number) => String(v),
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  const id = useId()
  return (
    <div className="sb-slider">
      <label htmlFor={id} className="sb-slider__label">
        {label} <output htmlFor={id}>{format(value)}</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

/** A row of mutually exclusive options (a switch with two or more positions). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: NoInfer<T>; label: React.ReactNode }[]
  value: T
  onChange: (v: NoInfer<T>) => void
}) {
  return (
    <div className="sb-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={cx('sb-seg__opt', o.value === value && 'is-on')}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            const i = options.findIndex((x) => x.value === value)
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault()
              onChange(options[(i + 1) % options.length].value)
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault()
              onChange(options[(i - 1 + options.length) % options.length].value)
            }
          }}
          tabIndex={o.value === value ? 0 : -1}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
