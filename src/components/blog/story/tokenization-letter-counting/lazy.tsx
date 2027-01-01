'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const TwoViews = dynamic(() => load().then((m) => m.TwoViews))
export const DrawCuts = dynamic(() => load().then((m) => m.DrawCuts))
export const ThreeWays = dynamic(() => load().then((m) => m.ThreeWays))
export const SealedBox = dynamic(() => load().then((m) => m.SealedBox))
export const CountingChart = dynamic(() => load().then((m) => m.CountingChart))
export const RareLetters = dynamic(() => load().then((m) => m.RareLetters))
export const FormatChips = dynamic(() => load().then((m) => m.FormatChips))
export const SpellOut = dynamic(() => load().then((m) => m.SpellOut))
export const FixMenu = dynamic(() => load().then((m) => m.FixMenu))
export const ReadWrite = dynamic(() => load().then((m) => m.ReadWrite))
