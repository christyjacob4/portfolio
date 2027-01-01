'use client'

// What the post's MDX can use: one next/dynamic wrapper per figure in ./index.ts.
// Every export of this file becomes an MDX component for this post, so export
// figures only. They render on the server and load as one chunk for this post.

import dynamic from 'next/dynamic'

const load = () => import('./index')

export const OpeningCall = dynamic(() => load().then((m) => m.OpeningCall))
export const FourFiles = dynamic(() => load().then((m) => m.FourFiles))
export const CFileReader = dynamic(() => load().then((m) => m.CFileReader))
export const DatumBoxes = dynamic(() => load().then((m) => m.DatumBoxes))
export const TextBytes = dynamic(() => load().then((m) => m.TextBytes))
export const MistakeLab = dynamic(() => load().then((m) => m.MistakeLab))
export const SqlLine = dynamic(() => load().then((m) => m.SqlLine))
export const ControlLines = dynamic(() => load().then((m) => m.ControlLines))
export const NameBuilder = dynamic(() => load().then((m) => m.NameBuilder))
export const BuildPicture = dynamic(() => load().then((m) => m.BuildPicture))
export const TheTrip = dynamic(() => load().then((m) => m.TheTrip))
export const WhichFile = dynamic(() => load().then((m) => m.WhichFile))
export const PretendTerminal = dynamic(() => load().then((m) => m.PretendTerminal))
export const DockerfileSteps = dynamic(() => load().then((m) => m.DockerfileSteps))
export const TestDiff = dynamic(() => load().then((m) => m.TestDiff))
export const AddTestCase = dynamic(() => load().then((m) => m.AddTestCase))
export const StrictSwitch = dynamic(() => load().then((m) => m.StrictSwitch))
