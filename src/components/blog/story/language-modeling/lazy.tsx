'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const DogBitesMan = dynamic(() => load().then((m) => m.DogBitesMan))
export const CutTheWord = dynamic(() => load().then((m) => m.CutTheWord))
export const BpeLab = dynamic(() => load().then((m) => m.BpeLab))
export const OneHotDense = dynamic(() => load().then((m) => m.OneHotDense))
export const EmbeddingMap = dynamic(() => load().then((m) => m.EmbeddingMap))
export const AverageOrder = dynamic(() => load().then((m) => m.AverageOrder))
export const SlotsFit = dynamic(() => load().then((m) => m.SlotsFit))
export const RnnByHand = dynamic(() => load().then((m) => m.RnnByHand))
export const UnrolledNotes = dynamic(() => load().then((m) => m.UnrolledNotes))
export const RepeatedMultiply = dynamic(() => load().then((m) => m.RepeatedMultiply))
export const SignalBack = dynamic(() => load().then((m) => m.SignalBack))
export const GatedMemory = dynamic(() => load().then((m) => m.GatedMemory))
export const Squeeze = dynamic(() => load().then((m) => m.Squeeze))
export const WaitingLine = dynamic(() => load().then((m) => m.WaitingLine))
export const WishList = dynamic(() => load().then((m) => m.WishList))
