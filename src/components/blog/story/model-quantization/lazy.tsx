'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const TryBits = dynamic(() => load().then((m) => m.TryBits))
export const SnapToGrid = dynamic(() => load().then((m) => m.SnapToGrid))
export const ZeroPoint = dynamic(() => load().then((m) => m.ZeroPoint))
export const ErrorsAdd = dynamic(() => load().then((m) => m.ErrorsAdd))
export const SplitRow = dynamic(() => load().then((m) => m.SplitRow))
export const MemoryCalc = dynamic(() => load().then((m) => m.MemoryCalc))
export const BitFlipper = dynamic(() => load().then((m) => m.BitFlipper))
export const FormatBits = dynamic(() => load().then((m) => m.FormatBits))
export const SixteenPlaces = dynamic(() => load().then((m) => m.SixteenPlaces))
export const ClipSearch = dynamic(() => load().then((m) => m.ClipSearch))
export const GroupCost = dynamic(() => load().then((m) => m.GroupCost))
export const Staircase = dynamic(() => load().then((m) => m.Staircase))
export const TrainOnStaircase = dynamic(() => load().then((m) => m.TrainOnStaircase))
export const RepayLayer = dynamic(() => load().then((m) => m.RepayLayer))
export const ProtectColumn = dynamic(() => load().then((m) => m.ProtectColumn))
export const Scoreboard = dynamic(() => load().then((m) => m.Scoreboard))
export const ChooseForMe = dynamic(() => load().then((m) => m.ChooseForMe))
export const GgufBits = dynamic(() => load().then((m) => m.GgufBits))
export const BitsVsDamage = dynamic(() => load().then((m) => m.BitsVsDamage))
export const HandRow = dynamic(() => load().then((m) => m.HandRow))
