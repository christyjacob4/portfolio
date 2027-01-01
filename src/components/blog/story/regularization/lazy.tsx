'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const ReportCards = dynamic(() => load().then((m) => m.ReportCards))
export const CurvePick = dynamic(() => load().then((m) => m.CurvePick))
export const GapCurves = dynamic(() => load().then((m) => m.GapCurves))
export const ShuffledLabels = dynamic(() => load().then((m) => m.ShuffledLabels))
export const RemedyTable = dynamic(() => load().then((m) => m.RemedyTable))
export const DecayWalk = dynamic(() => load().then((m) => m.DecayWalk))
export const RidgeFit = dynamic(() => load().then((m) => m.RidgeFit))
export const WeightPictures = dynamic(() => load().then((m) => m.WeightPictures))
export const DropoutLab = dynamic(() => load().then((m) => m.DropoutLab))
export const KnockOut = dynamic(() => load().then((m) => m.KnockOut))
export const DepthLab = dynamic(() => load().then((m) => m.DepthLab))
export const PathsLab = dynamic(() => load().then((m) => m.PathsLab))
export const TrainDeep = dynamic(() => load().then((m) => m.TrainDeep))
export const NormGrid = dynamic(() => load().then((m) => m.NormGrid))
export const NormCompute = dynamic(() => load().then((m) => m.NormCompute))
export const BlockFlow = dynamic(() => load().then((m) => m.BlockFlow))
export const Ladder = dynamic(() => load().then((m) => m.Ladder))
export const Toolbox = dynamic(() => load().then((m) => m.Toolbox))
export const DropNormLab = dynamic(() => load().then((m) => m.DropNormLab))
export const ClipLab = dynamic(() => load().then((m) => m.ClipLab))
export const FadeChain = dynamic(() => load().then((m) => m.FadeChain))
export const DropoutSteps = dynamic(() => load().then((m) => m.DropoutSteps))
