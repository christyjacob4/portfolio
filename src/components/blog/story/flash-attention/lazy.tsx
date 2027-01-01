'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const ProfileCompare = dynamic(() => load().then((m) => m.ProfileCompare))
export const MatrixSize = dynamic(() => load().then((m) => m.MatrixSize))
export const MemoryLevels = dynamic(() => load().then((m) => m.MemoryLevels))
export const TripsTimeline = dynamic(() => load().then((m) => m.TripsTimeline))
export const TileWindow = dynamic(() => load().then((m) => m.TileWindow))
export const TileBudget = dynamic(() => load().then((m) => m.TileBudget))
export const RunningSoftmax = dynamic(() => load().then((m) => m.RunningSoftmax))
export const SoftmaxPlayground = dynamic(() => load().then((m) => m.SoftmaxPlayground))
export const KernelWalk = dynamic(() => load().then((m) => m.KernelWalk))
export const MemoryVsLength = dynamic(() => load().then((m) => m.MemoryVsLength))
export const PaperResults = dynamic(() => load().then((m) => m.PaperResults))
export const Versions = dynamic(() => load().then((m) => m.Versions))
export const GrowthByDoubling = dynamic(() => load().then((m) => m.GrowthByDoubling))
