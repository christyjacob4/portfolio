'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const Unfold = dynamic(() => load().then((m) => m.Unfold))
export const ArrowLab = dynamic(() => load().then((m) => m.ArrowLab))
export const DimSeven = dynamic(() => load().then((m) => m.DimSeven))
export const TemplateLineup = dynamic(() => load().then((m) => m.TemplateLineup))
export const TemplateMatch = dynamic(() => load().then((m) => m.TemplateMatch))
export const AngleLab = dynamic(() => load().then((m) => m.AngleLab))
export const TenTemplates = dynamic(() => load().then((m) => m.TenTemplates))
export const MiniMatmul = dynamic(() => load().then((m) => m.MiniMatmul))
export const ShapeLab = dynamic(() => load().then((m) => m.ShapeLab))
export const TensorShapes = dynamic(() => load().then((m) => m.TensorShapes))
export const LineTry = dynamic(() => load().then((m) => m.LineTry))
export const FoldPlane = dynamic(() => load().then((m) => m.FoldPlane))
export const ParamCounter = dynamic(() => load().then((m) => m.ParamCounter))
export const ForwardPass = dynamic(() => load().then((m) => m.ForwardPass))
export const SevenThroughNet = dynamic(() => load().then((m) => m.SevenThroughNet))
export const SoftmaxLab = dynamic(() => load().then((m) => m.SoftmaxLab))
export const SevenBelief = dynamic(() => load().then((m) => m.SevenBelief))
export const LossCurve = dynamic(() => load().then((m) => m.LossCurve))
export const SlopeWalk = dynamic(() => load().then((m) => m.SlopeWalk))
export const BackpropChain = dynamic(() => load().then((m) => m.BackpropChain))
export const BatchNoise = dynamic(() => load().then((m) => m.BatchNoise))
export const DescentLab = dynamic(() => load().then((m) => m.DescentLab))

// Figures with their own data load as separate chunks, only when they are on the page.
export const TrainingReplay = dynamic(() => import('./Replay').then((m) => m.TrainingReplay))
export const LoopLines = dynamic(() => import('./Loop').then((m) => m.LoopLines))
export const ZeroGradCurves = dynamic(() => import('./Loop').then((m) => m.ZeroGradCurves))
export const SymmetryDemo = dynamic(() => import('./Loop').then((m) => m.SymmetryDemo))
export const DrawDigit = dynamic(() => import('./Draw').then((m) => m.DrawDigit))
