'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const ThreePasses = dynamic(() => load().then((m) => m.ThreePasses))
export const WorkTriangle = dynamic(() => load().then((m) => m.WorkTriangle))
export const ChangedCells = dynamic(() => load().then((m) => m.ChangedCells))
export const DependencyCone = dynamic(() => load().then((m) => m.DependencyCone))
export const WhoReadsWhat = dynamic(() => load().then((m) => m.WhoReadsWhat))
export const DecodeStep = dynamic(() => load().then((m) => m.DecodeStep))
export const StepCost = dynamic(() => load().then((m) => m.StepCost))
export const CacheCalculator = dynamic(() => load().then((m) => m.CacheCalculator))
export const GpuMemoryBar = dynamic(() => load().then((m) => m.GpuMemoryBar))
export const CacheByContext = dynamic(() => load().then((m) => m.CacheByContext))
export const HeadSharing = dynamic(() => load().then((m) => m.HeadSharing))
export const PrefixReuse = dynamic(() => load().then((m) => m.PrefixReuse))
export const CacheSizes = dynamic(() => load().then((m) => m.CacheSizes))
