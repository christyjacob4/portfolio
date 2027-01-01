// The shared story runtime in one module. Only src/components/story/lazy.tsx
// imports it (through next/dynamic), so it becomes one chunk that only story
// posts load. Each post's figures are a second chunk of their own
// (src/components/blog/story/<slug>/lazy.tsx). Styles are inlined into the page
// head instead: see src/lib/story/styles.ts.
import { storyComponents } from './index'

export { StoryShell, StoryTools } from './Shell'

export const {
  Act,
  Diagnostic,
  CheckYourself,
  SkillMap,
  Figure,
  Steps,
  Step,
  Stepper,
  Point,
  Scrub,
  Deep,
  Note,
  Choice,
  Estimate,
  NumberAnswer,
  Sort,
  Match,
  Pick,
} = storyComponents
