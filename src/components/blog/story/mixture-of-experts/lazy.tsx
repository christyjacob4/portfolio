'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const NameVsNumbers = dynamic(() => load().then((m) => m.NameVsNumbers))
export const DenseCost = dynamic(() => load().then((m) => m.DenseCost))
export const SplitIntoExperts = dynamic(() => load().then((m) => m.SplitIntoExperts))
export const RouteTokens = dynamic(() => load().then((m) => m.RouteTokens))
export const RouterByHand = dynamic(() => load().then((m) => m.RouterByHand))
export const CollapseSim = dynamic(() => load().then((m) => m.CollapseSim))
export const SeatsPerExpert = dynamic(() => load().then((m) => m.SeatsPerExpert))
export const SwitchLayer = dynamic(() => load().then((m) => m.SwitchLayer))
export const SwitchVsTop2 = dynamic(() => load().then((m) => m.SwitchVsTop2))
export const SameWork = dynamic(() => load().then((m) => m.SameWork))
export const AllToAll = dynamic(() => load().then((m) => m.AllToAll))
export const ParamCalculator = dynamic(() => load().then((m) => m.ParamCalculator))
export const DesignCompare = dynamic(() => load().then((m) => m.DesignCompare))
export const TheCatch = dynamic(() => load().then((m) => m.TheCatch))
export const Dashboard = dynamic(() => load().then((m) => m.Dashboard))
export const BalanceLoss = dynamic(() => load().then((m) => m.BalanceLoss))
export const PrecisionTable = dynamic(() => load().then((m) => m.PrecisionTable))
