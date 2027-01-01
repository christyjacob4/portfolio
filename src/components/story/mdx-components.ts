// What a `layout: story` post adds to the MDX components: the shared story
// components, plus that post's own figures. Imported by CustomMDX
// (src/components/mdx.tsx) only for story posts. Every entry is a next/dynamic
// wrapper, so other posts never download the story code or styles.

import {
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
} from './lazy'

export const storyMdxComponents = {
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

/** The shared story components plus the figures of one post. */
export async function storyMdxComponentsFor(slug: string) {
  const { getStoryEntry } = await import('@/lib/story/registry')
  const figures = await getStoryEntry(slug).figures()
  return { ...storyMdxComponents, ...figures }
}
