'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const Continuations = dynamic(() => load().then((m) => m.Continuations))
export const StagesMap = dynamic(() => load().then((m) => m.StagesMap))
export const StageStrip = dynamic(() => load().then((m) => m.StageStrip))
export const DemoPull = dynamic(() => load().then((m) => m.DemoPull))
export const BeTheAnnotator = dynamic(() => load().then((m) => m.BeTheAnnotator))
export const ChanceOfWinning = dynamic(() => load().then((m) => m.ChanceOfWinning))
export const LeashDial = dynamic(() => load().then((m) => m.LeashDial))
export const PPOLoop = dynamic(() => load().then((m) => m.PPOLoop))
export const ClipCurve = dynamic(() => load().then((m) => m.ClipCurve))
export const ModelsInMemory = dynamic(() => load().then((m) => m.ModelsInMemory))
export const PipelineCompare = dynamic(() => load().then((m) => m.PipelineCompare))
export const DPOLossBars = dynamic(() => load().then((m) => m.DPOLossBars))
export const CritiqueRevise = dynamic(() => load().then((m) => m.CritiqueRevise))
export const WhoLabels = dynamic(() => load().then((m) => m.WhoLabels))
export const Transcripts = dynamic(() => load().then((m) => m.Transcripts))
export const FullRecipe = dynamic(() => load().then((m) => m.FullRecipe))
export const PathOfTheReply = dynamic(() => load().then((m) => m.PathOfTheReply))
