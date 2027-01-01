'use client'

import React, { createContext, useContext } from 'react'
import type { Role } from '@/lib/story/levels'

/**
 * Set by <Diagnostic> and <CheckYourself> around each question they hold, so a
 * question knows its default role, its number, and (in the diagnostic) whether
 * it is the one on screen.
 */
export type QuestionSlot = {
  group: 'diagnostic' | 'check'
  index: number
  total: number
  /** Diagnostic only: this question is the one currently shown. */
  current?: boolean
  /** Diagnostic only: call after the reader answers, to move on. */
  onAnswered?: () => void
}

const SlotContext = createContext<QuestionSlot | null>(null)

export function QuestionSlotProvider({
  slot,
  children,
}: {
  slot: QuestionSlot
  children: React.ReactNode
}) {
  return <SlotContext.Provider value={slot}>{children}</SlotContext.Provider>
}

export function useQuestionSlot(): QuestionSlot | null {
  return useContext(SlotContext)
}

export function defaultRole(slot: QuestionSlot | null, role?: Role): Role {
  if (role) return role
  if (slot?.group === 'diagnostic') return 'diagnostic'
  if (slot?.group === 'check') return 'final'
  return 'act'
}

/**
 * Click-in-figure questions: <Pick> provides this to the figure it wraps. The
 * figure renders its clickable targets with usePick().
 */
export type PickApi = {
  /** Values currently selected (multi) or the last pick (single). */
  selected: string[]
  /** Toggle (multi) or choose (single) a target. */
  pick: (value: string) => void
  /** The question is settled; targets should stop accepting picks and show the answer. */
  resolved: boolean
  /** Correct values, for the figure to mark once resolved. */
  answer: string[]
  /** Values the reader tried that were wrong. */
  wrong: string[]
  multi: boolean
}

const PickContext = createContext<PickApi | null>(null)

export function PickProvider({ api, children }: { api: PickApi; children: React.ReactNode }) {
  return <PickContext.Provider value={api}>{children}</PickContext.Provider>
}

/** Inside a <Pick> question, returns the pick API; elsewhere null (the figure is then just a figure). */
export function usePick(): PickApi | null {
  return useContext(PickContext)
}
