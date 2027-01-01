'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const NightShift = dynamic(() => load().then((m) => m.NightShift))
export const BreakIt = dynamic(() => load().then((m) => m.BreakIt))
export const BarePodLab = dynamic(() => load().then((m) => m.BarePodLab))
export const DeployLab = dynamic(() => load().then((m) => m.DeployLab))
export const LoopDial = dynamic(() => load().then((m) => m.LoopDial))
export const MapExplorer = dynamic(() => load().then((m) => m.MapExplorer))
export const MapPick = dynamic(() => load().then((m) => m.MapPick))
export const TracePick = dynamic(() => load().then((m) => m.TracePick))
export const Trace = dynamic(() => load().then((m) => m.Trace))
export const NightReplay = dynamic(() => load().then((m) => m.NightReplay))
export const PodEditor = dynamic(() => load().then((m) => m.PodEditor))
export const KubectlTerminal = dynamic(() => load().then((m) => m.KubectlTerminal))
export const ServiceLab = dynamic(() => load().then((m) => m.ServiceLab))
