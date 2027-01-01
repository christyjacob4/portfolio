'use client'

// next/dynamic wrappers around the story runtime (src/components/story/runtime.ts).
// Server rendering stays on, so every component's HTML is in the page before
// JavaScript loads; the code is one chunk that only story posts fetch.
// Adding a shared component: add it to story/index.ts and runtime.ts, then add
// one line here and its name in mdx-components.ts. A post's own figures do not
// go here: they live in src/components/blog/story/<slug>/.

import dynamic from 'next/dynamic'

export const StoryShell = dynamic(() => import('./runtime').then((m) => m.StoryShell))
export const StoryTools = dynamic(() => import('./runtime').then((m) => m.StoryTools))

export const Act = dynamic(() => import('./runtime').then((m) => m.Act))
export const Diagnostic = dynamic(() => import('./runtime').then((m) => m.Diagnostic))
export const CheckYourself = dynamic(() => import('./runtime').then((m) => m.CheckYourself))
export const SkillMap = dynamic(() => import('./runtime').then((m) => m.SkillMap))
export const Figure = dynamic(() => import('./runtime').then((m) => m.Figure))
export const Steps = dynamic(() => import('./runtime').then((m) => m.Steps))
export const Step = dynamic(() => import('./runtime').then((m) => m.Step))
export const Stepper = dynamic(() => import('./runtime').then((m) => m.Stepper))
export const Point = dynamic(() => import('./runtime').then((m) => m.Point))
export const Scrub = dynamic(() => import('./runtime').then((m) => m.Scrub))
export const Deep = dynamic(() => import('./runtime').then((m) => m.Deep))
export const Note = dynamic(() => import('./runtime').then((m) => m.Note))
export const Choice = dynamic(() => import('./runtime').then((m) => m.Choice))
export const Estimate = dynamic(() => import('./runtime').then((m) => m.Estimate))
export const NumberAnswer = dynamic(() => import('./runtime').then((m) => m.NumberAnswer))
export const Sort = dynamic(() => import('./runtime').then((m) => m.Sort))
export const Match = dynamic(() => import('./runtime').then((m) => m.Match))
export const Pick = dynamic(() => import('./runtime').then((m) => m.Pick))
