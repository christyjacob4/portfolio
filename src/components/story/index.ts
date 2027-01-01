// Every MDX component a story post can use. Registered in src/components/mdx.tsx
// and only merged in for posts with `layout: story`, so other posts are untouched.

import { Act } from './Act'
import { CheckYourself, Diagnostic } from './groups'
import { Figure, Step, Stepper, Steps } from './figure'
import { Deep, Note, Point, Scrub } from './prose'
import { SkillMap } from './SkillMap'
import { Choice } from './questions/Choice'
import { Estimate } from './questions/Estimate'
import { NumberAnswer } from './questions/NumberAnswer'
import { Match, Sort } from './questions/Arrange'
import { Pick } from './questions/Pick'

export const storyComponents = {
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
}
