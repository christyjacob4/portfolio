'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const OpeningRace = dynamic(() => load().then((m) => m.OpeningRace))
export const StepTimeBar = dynamic(() => load().then((m) => m.StepTimeBar))
export const BatchWall = dynamic(() => load().then((m) => m.BatchWall))
export const DraftGuess = dynamic(() => load().then((m) => m.DraftGuess))
export const RoundTrace = dynamic(() => load().then((m) => m.RoundTrace))
export const RuleBars = dynamic(() => load().then((m) => m.RuleBars))
export const GreedyFlaw = dynamic(() => load().then((m) => m.GreedyFlaw))
export const LeftoverBuilder = dynamic(() => load().then((m) => m.LeftoverBuilder))
export const Bookkeeping = dynamic(() => load().then((m) => m.Bookkeeping))
export const ExactnessLab = dynamic(() => load().then((m) => m.ExactnessLab))
export const SurvivalBars = dynamic(() => load().then((m) => m.SurvivalBars))
export const SpeedupCalculator = dynamic(() => load().then((m) => m.SpeedupCalculator))
export const MedusaTree = dynamic(() => load().then((m) => m.MedusaTree))
export const LayerStack = dynamic(() => load().then((m) => m.LayerStack))
export const WorkloadBars = dynamic(() => load().then((m) => m.WorkloadBars))
