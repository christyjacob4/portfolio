// Story posts by slug: the skills, the figure stylesheet and the figures of each.
// A post with `layout: story` in its frontmatter must have an entry here (the
// build fails loudly if it does not). Everything a post owns sits in two places
// named after its slug, so two posts never share a file:
//   src/lib/story/posts/<slug>.ts            its skills
//   src/components/blog/story/<slug>/        its figures, figures.css and lazy.tsx

import type { ComponentType } from 'react'
import type { StoryConfig } from './levels'
import deepLearningFromFirstPrinciples from './posts/deep-learning-from-first-principles'
import optimizers from './posts/optimizers'
import regularization from './posts/regularization'
import languageModeling from './posts/language-modeling'
import attentionIsAllYouNeed from './posts/attention-is-all-you-need'
import kvCaching from './posts/kv-caching'
import flashAttention from './posts/flash-attention'
import lora from './posts/lora'
import mixtureOfExperts from './posts/mixture-of-experts'
import modelQuantization from './posts/model-quantization'
import rlhf from './posts/rlhf'
import speculativeDecoding from './posts/speculative-decoding'
import turboquant from './posts/turboquant'
import tokenizationLetterCounting from './posts/tokenization-letter-counting'
import kubernetes from './posts/kubernetes'
import postgresExtensions from './posts/postgres-extensions'

type Figures = Record<string, ComponentType<any>>

type StoryEntry = {
  config: StoryConfig
  /** The post's figure stylesheets, from the repo root. Inlined into its page with story.css. */
  styles: string[]
  /** The post's figures as MDX components: every export of its lazy.tsx. */
  figures: () => Promise<Figures>
}

function entry(config: StoryConfig, figures: () => Promise<Figures>): [string, StoryEntry] {
  return [
    config.slug,
    { config, styles: [`src/components/blog/story/${config.slug}/figures.css`], figures },
  ]
}

const entries: Record<string, StoryEntry> = Object.fromEntries([
  entry(deepLearningFromFirstPrinciples, () => import('@/components/blog/story/deep-learning-from-first-principles/lazy')),
  entry(optimizers, () => import('@/components/blog/story/optimizers/lazy')),
  entry(regularization, () => import('@/components/blog/story/regularization/lazy')),
  entry(languageModeling, () => import('@/components/blog/story/language-modeling/lazy')),
  entry(attentionIsAllYouNeed, () => import('@/components/blog/story/attention-is-all-you-need/lazy')),
  entry(kvCaching, () => import('@/components/blog/story/kv-caching/lazy')),
  entry(flashAttention, () => import('@/components/blog/story/flash-attention/lazy')),
  entry(lora, () => import('@/components/blog/story/lora/lazy')),
  entry(mixtureOfExperts, () => import('@/components/blog/story/mixture-of-experts/lazy')),
  entry(modelQuantization, () => import('@/components/blog/story/model-quantization/lazy')),
  entry(rlhf, () => import('@/components/blog/story/rlhf/lazy')),
  entry(speculativeDecoding, () => import('@/components/blog/story/speculative-decoding/lazy')),
  entry(turboquant, () => import('@/components/blog/story/turboquant/lazy')),
  entry(tokenizationLetterCounting, () => import('@/components/blog/story/tokenization-letter-counting/lazy')),
  entry(kubernetes, () => import('@/components/blog/story/kubernetes/lazy')),
  entry(postgresExtensions, () => import('@/components/blog/story/postgres-extensions/lazy')),
])

export function getStoryEntry(slug: string): StoryEntry {
  const e = entries[slug]
  if (!e) {
    throw new Error(
      `Post "${slug}" has layout: story but no story config. Add one in src/lib/story/posts/ and register it in src/lib/story/registry.ts.`,
    )
  }
  return e
}
