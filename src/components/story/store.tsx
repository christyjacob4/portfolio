'use client'

// The one place quiz and progress state lives for a story post.
//
// - Keyed by post slug in localStorage ("cj-story:v1:<slug>").
// - Safe when storage is unavailable (private mode, blocked cookies): state
//   stays in memory for the visit and the map says progress cannot be kept.
// - Server render and first client render use an empty progress, so the HTML
//   is identical with or without saved state; saved state loads after mount.
//
// A second, separate store (the "figure bus") carries values shared between
// prose and figures: scrubbable numbers and the term currently pointed at.
// It is kept apart so hovering a term does not re-render every question.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  emptyProgress,
  levels as computeLevels,
  outcome,
  parseProgress,
  placement as computePlacement,
  type Progress,
  type QuestionRecord,
  type Role,
  type StoryConfig,
} from '@/lib/story/levels'

const KEY = (slug: string) => `cj-story:v1:${slug}`

function readStorage(slug: string): { progress: Progress; ok: boolean } {
  try {
    const raw = window.localStorage.getItem(KEY(slug))
    return { progress: parseProgress(raw), ok: true }
  } catch {
    return { progress: emptyProgress(), ok: false }
  }
}

function writeStorage(slug: string, p: Progress): boolean {
  try {
    window.localStorage.setItem(KEY(slug), JSON.stringify(p))
    return true
  } catch {
    return false
  }
}

function clearStorage(slug: string) {
  try {
    window.localStorage.removeItem(KEY(slug))
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

type StoryContextValue = {
  config: StoryConfig
  progress: Progress
  /** Saved progress has been read (always true after mount). */
  hydrated: boolean
  /** Progress can be kept in this browser. */
  storageOk: boolean
  update: (fn: (p: Progress) => Progress) => void
  reset: () => void
  mapOpen: boolean
  setMapOpen: (open: boolean) => void
  activeAct: string | null
  setActiveAct: (id: string | null) => void
}

const StoryContext = createContext<StoryContextValue | null>(null)

export function StoryProvider({
  config,
  children,
}: {
  config: StoryConfig
  children: React.ReactNode
}) {
  const [progress, setProgress] = useState<Progress>(emptyProgress)
  const [hydrated, setHydrated] = useState(false)
  const [storageOk, setStorageOk] = useState(true)
  const [mapOpen, setMapOpen] = useState(false)
  const [activeAct, setActiveAct] = useState<string | null>(null)
  const slug = config.slug

  // The latest progress, so several updates in one event compose correctly
  // and storage writes happen outside React's state updaters. Every write to
  // `progress` goes through this ref.
  const current = useRef(progress)

  const update = useCallback(
    (fn: (p: Progress) => Progress) => {
      const prev = current.current
      const next = fn(prev)
      if (next === prev) return
      current.current = next
      setProgress(next)
      if (!writeStorage(slug, next)) setStorageOk(false)
    },
    [slug],
  )

  const reset = useCallback(() => {
    clearStorage(slug)
    current.current = emptyProgress()
    setProgress(current.current)
  }, [slug])

  useEffect(() => {
    // Saved progress is read after mount (not during render) so the server
    // HTML and the first client render match.
    const { progress: saved, ok } = readStorage(slug)
    current.current = saved
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from localStorage, an external system
    setProgress(saved)
    setStorageOk(ok)
    setHydrated(true)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY(slug)) return
      current.current = parseProgress(e.newValue)
      setProgress(current.current)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [slug])

  const value = useMemo(
    () => ({
      config,
      progress,
      hydrated,
      storageOk,
      update,
      reset,
      mapOpen,
      setMapOpen,
      activeAct,
      setActiveAct,
    }),
    [config, progress, hydrated, storageOk, update, reset, mapOpen, activeAct],
  )

  return (
    <StoryContext.Provider value={value}>
      <FigureBusProvider>{children}</FigureBusProvider>
    </StoryContext.Provider>
  )
}

/** Story state. Outside a StoryProvider it returns an inert stand-in, so components never crash. */
export function useStory(): StoryContextValue {
  const ctx = useContext(StoryContext)
  if (ctx) return ctx
  return FALLBACK
}

const FALLBACK: StoryContextValue = {
  config: { slug: 'none', skills: [] },
  progress: emptyProgress(),
  hydrated: false,
  storageOk: false,
  update: () => {},
  reset: () => {},
  mapOpen: false,
  setMapOpen: () => {},
  activeAct: null,
  setActiveAct: () => {},
}

export function useLevels() {
  const { config, progress } = useStory()
  return useMemo(() => computeLevels(config, progress), [config, progress])
}

export function usePlacement() {
  const { config, progress } = useStory()
  return useMemo(() => computePlacement(config, progress), [config, progress])
}

export type QuestionMeta = {
  id: string
  role: Role
  skills: string[]
  folds?: string[]
}

/**
 * State and actions for one question. Every question kind uses this, so the
 * record format (and therefore the level model) is the same for all of them.
 */
export function useQuestion(meta: QuestionMeta) {
  const { progress, update } = useStory()
  const rec = progress.q[meta.id]
  // A question's id, role and skills come from its MDX props and do not change.
  const metaRef = useRef(meta)

  const write = useCallback(
    (fn: (r: QuestionRecord) => QuestionRecord) => {
      update((p) => {
        const m = metaRef.current
        const prev: QuestionRecord = p.q[m.id] ?? {
          role: m.role,
          skills: m.skills,
          attempts: [],
          hintAfter: null,
          revealAfter: null,
          folds: m.folds,
          t: 0,
        }
        const next = fn({ ...prev, role: m.role, skills: m.skills, folds: m.folds })
        return { ...p, q: { ...p.q, [m.id]: { ...next, t: Date.now() } } }
      })
    },
    [update],
  )

  /** Record an attempt. Returns nothing; read the new state from `rec`. */
  const attempt = useCallback(
    (ok: boolean, v?: unknown) => write((r) => ({ ...r, attempts: [...r.attempts, { ok, v }] })),
    [write],
  )
  /** Mark that a hint or narrower question has been shown. */
  const hint = useCallback(
    () => write((r) => (r.hintAfter === null ? { ...r, hintAfter: r.attempts.length } : r)),
    [write],
  )
  /** The reader asked to be told, or ran out of tries. */
  const reveal = useCallback(
    () => write((r) => (r.revealAfter === null ? { ...r, revealAfter: r.attempts.length } : r)),
    [write],
  )
  /** Forget this question (used by "Try again"). Level effects of earlier tries go too. */
  const clear = useCallback(
    () =>
      update((p) => {
        const q = { ...p.q }
        delete q[metaRef.current.id]
        return { ...p, q }
      }),
    [update],
  )

  return { rec, outcome: outcome(rec), attempt, hint, reveal, clear }
}

/** Has this question been settled (answered right, or shown)? Figures use it to play the real outcome. */
export function useResolved(id: string): boolean {
  const { progress } = useStory()
  return outcome(progress.q[id]).resolved
}

// ---------------------------------------------------------------------------
// Figure bus: shared values and pointing
// ---------------------------------------------------------------------------

type BusState = { values: Record<string, number>; pointed: string | null }

function createBus() {
  let state: BusState = { values: {}, pointed: null }
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(fn: (s: BusState) => BusState) {
      const next = fn(state)
      if (next === state) return
      state = next
      listeners.forEach((l) => l())
    },
    subscribe(l: () => void) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
}
type Bus = ReturnType<typeof createBus>

const BusContext = createContext<Bus | null>(null)
const SERVER_BUS: BusState = { values: {}, pointed: null }

export function FigureBusProvider({ children }: { children: React.ReactNode }) {
  const [bus] = useState(createBus)
  return <BusContext.Provider value={bus}>{children}</BusContext.Provider>
}

function useBus(): Bus {
  const bus = useContext(BusContext)
  // A module-level bus keeps figures working outside a provider (e.g. a figure reused in an old post).
  return bus ?? GLOBAL_BUS
}
const GLOBAL_BUS = createBus()

/**
 * A number shared between prose and figures, e.g. a <Scrub> in the text and
 * the figure it drives. Returns [value, setValue].
 */
export function useStoryValue(key: string, initial: number): [number, (v: number) => void] {
  const bus = useBus()
  const value = useSyncExternalStore(
    bus.subscribe,
    () => bus.get().values[key] ?? initial,
    () => SERVER_BUS.values[key] ?? initial,
  )
  const set = useCallback(
    (v: number) =>
      bus.set((s) => (s.values[key] === v ? s : { ...s, values: { ...s.values, [key]: v } })),
    [bus, key],
  )
  return [value, set]
}

/**
 * Prose-to-figure pointing. `<Point to="k">` in the text and an element in a
 * figure that calls usePoint("k") light up together, whichever one is hovered
 * or focused. Keys can share a prefix: usePoint("row:it") is active for "row:it".
 * Returns { active, on, off } where on/off are handlers for the figure element.
 */
export function usePoint(key: string) {
  const bus = useBus()
  const pointed = useSyncExternalStore(
    bus.subscribe,
    () => bus.get().pointed,
    () => null,
  )
  const on = useCallback(() => bus.set((s) => ({ ...s, pointed: key })), [bus, key])
  const off = useCallback(
    () => bus.set((s) => (s.pointed === key ? { ...s, pointed: null } : s)),
    [bus, key],
  )
  return { active: pointed === key, on, off }
}

/** The key currently pointed at, for figures that light several elements from one key. */
export function usePointed(): string | null {
  const bus = useBus()
  return useSyncExternalStore(
    bus.subscribe,
    () => bus.get().pointed,
    () => null,
  )
}
