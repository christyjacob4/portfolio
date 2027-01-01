'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const TwoRuns = dynamic(() => load().then((m) => m.TwoRuns))
export const RunCurves = dynamic(() => load().then((m) => m.RunCurves))
export const Scoreboard = dynamic(() => load().then((m) => m.Scoreboard))
export const LrSweep = dynamic(() => load().then((m) => m.LrSweep))
export const ScheduleRuns = dynamic(() => load().then((m) => m.ScheduleRuns))
export const WarmupRuns = dynamic(() => load().then((m) => m.WarmupRuns))
export const RatioLab = dynamic(() => load().then((m) => m.RatioLab))
export const PathGuess = dynamic(() => load().then((m) => m.PathGuess))
export const ValleyLab = dynamic(() => load().then((m) => m.ValleyLab))
export const MomentumLab = dynamic(() => load().then((m) => m.MomentumLab))
export const RaceLab = dynamic(() => load().then((m) => m.RaceLab))
export const MomentumByHand = dynamic(() => load().then((m) => m.MomentumByHand))
export const PixelSteps = dynamic(() => load().then((m) => m.PixelSteps))
export const AdamInside = dynamic(() => load().then((m) => m.AdamInside))
export const BiasLab = dynamic(() => load().then((m) => m.BiasLab))
export const DecayLab = dynamic(() => load().then((m) => m.DecayLab))
export const LossLab = dynamic(() => load().then((m) => m.LossLab))
export const DrawSchedule = dynamic(() => load().then((m) => m.DrawSchedule))
export const RecipeLine = dynamic(() => load().then((m) => m.RecipeLine))
export const WakeUp = dynamic(() => load().then((m) => m.WakeUp))
