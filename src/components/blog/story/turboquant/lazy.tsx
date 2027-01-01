'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const CacheBill = dynamic(() => load().then((m) => m.CacheBill))
export const ScoreIsASum = dynamic(() => load().then((m) => m.ScoreIsASum))
export const PipelineMap = dynamic(() => load().then((m) => m.PipelineMap))
export const RotateDial = dynamic(() => load().then((m) => m.RotateDial))
export const SnapDemo = dynamic(() => load().then((m) => m.SnapDemo))
export const SameBell = dynamic(() => load().then((m) => m.SameBell))
export const PlaceLevels = dynamic(() => load().then((m) => m.PlaceLevels))
export const LloydLoop = dynamic(() => load().then((m) => m.LloydLoop))
export const DistortionChart = dynamic(() => load().then((m) => m.DistortionChart))
export const TwoEstimators = dynamic(() => load().then((m) => m.TwoEstimators))
export const ScoreScatter = dynamic(() => load().then((m) => m.ScoreScatter))
export const RunningTotal = dynamic(() => load().then((m) => m.RunningTotal))
export const SoftmaxShrink = dynamic(() => load().then((m) => m.SoftmaxShrink))
export const SignsTwoD = dynamic(() => load().then((m) => m.SignsTwoD))
export const CorrectionSpread = dynamic(() => load().then((m) => m.CorrectionSpread))
export const PipelineLive = dynamic(() => load().then((m) => m.PipelineLive))
export const PaperResults = dynamic(() => load().then((m) => m.PaperResults))
