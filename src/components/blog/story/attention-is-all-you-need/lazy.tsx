'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const Telephone = dynamic(() => load().then((m) => m.Telephone))
export const SentencePair = dynamic(() => load().then((m) => m.SentencePair))
export const PickTheWord = dynamic(() => load().then((m) => m.PickTheWord))
export const BothEndings = dynamic(() => load().then((m) => m.BothEndings))
export const AttentionByHand = dynamic(() => load().then((m) => m.AttentionByHand))
export const SingleVectorGrid = dynamic(() => load().then((m) => m.SingleVectorGrid))
export const ScaleSlider = dynamic(() => load().then((m) => m.ScaleSlider))
export const HeadsGrid = dynamic(() => load().then((m) => m.HeadsGrid))
export const RowSumHunt = dynamic(() => load().then((m) => m.RowSumHunt))
export const ShuffleTest = dynamic(() => load().then((m) => m.ShuffleTest))
export const PositionClock = dynamic(() => load().then((m) => m.PositionClock))
export const EncoderBlock = dynamic(() => load().then((m) => m.EncoderBlock))
export const GradientDepth = dynamic(() => load().then((m) => m.GradientDepth))
export const MaskGrid = dynamic(() => load().then((m) => m.MaskGrid))
export const ShiftedRows = dynamic(() => load().then((m) => m.ShiftedRows))
export const WarmupChart = dynamic(() => load().then((m) => m.WarmupChart))
export const DesignSwitch = dynamic(() => load().then((m) => m.DesignSwitch))
