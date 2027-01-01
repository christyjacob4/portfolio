'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const TrainedShare = dynamic(() => load().then((m) => m.TrainedShare))
export const MemoryBill = dynamic(() => load().then((m) => m.MemoryBill))
export const WhichGrid = dynamic(() => load().then((m) => m.WhichGrid))
export const RankBuilder = dynamic(() => load().then((m) => m.RankBuilder))
export const ZerosVsRank = dynamic(() => load().then((m) => m.ZerosVsRank))
export const CompressPicture = dynamic(() => load().then((m) => m.CompressPicture))
export const RankSweep = dynamic(() => load().then((m) => m.RankSweep))
export const BudgetBars = dynamic(() => load().then((m) => m.BudgetBars))
export const ThinMatrices = dynamic(() => load().then((m) => m.ThinMatrices))
export const ForwardPass = dynamic(() => load().then((m) => m.ForwardPass))
export const ThreeStarts = dynamic(() => load().then((m) => m.ThreeStarts))
export const ScaleKnob = dynamic(() => load().then((m) => m.ScaleKnob))
export const BlockPicker = dynamic(() => load().then((m) => m.BlockPicker))
export const MemoryCompare = dynamic(() => load().then((m) => m.MemoryCompare))
export const FourBit = dynamic(() => load().then((m) => m.FourBit))
export const MergeByHand = dynamic(() => load().then((m) => m.MergeByHand))
export const AdapterSwitcher = dynamic(() => load().then((m) => m.AdapterSwitcher))
export const AdapterMix = dynamic(() => load().then((m) => m.AdapterMix))
export const PeftCounts = dynamic(() => load().then((m) => m.PeftCounts))
export const SymptomLookup = dynamic(() => load().then((m) => m.SymptomLookup))
export const ChooseMethod = dynamic(() => load().then((m) => m.ChooseMethod))
