import type { StoryConfig } from '../levels'

// Skills (one per act) for "KV Caching".
// Plan: docs/story-blog/plans/kv-caching.md
const config: StoryConfig = {
  slug: 'kv-caching',
  skills: [
    {
      id: 'passes',
      act: 'reading-the-whole-page',
      title: 'Reading the whole page to write one word',
      can: 'Count the work a plain Transformer does to generate N tokens',
    },
    {
      id: 'unchanged',
      act: 'what-cannot-change',
      title: 'What cannot change',
      can: 'Say exactly which values stay the same from one step to the next, and why',
    },
    {
      id: 'cache',
      act: 'keep-the-keys-and-values',
      title: 'Keep the keys and values',
      can: 'Trace one decode step with a cache: what is computed, what is read, what is added',
    },
    {
      id: 'size',
      act: 'the-bill',
      title: 'The bill',
      can: 'Compute a cache’s size from layers, heads, head size, length and users',
    },
    {
      id: 'wall',
      act: 'the-wall',
      title: 'The wall',
      can: 'Say why the cache, not the weights, becomes the limit when serving many users',
    },
    {
      id: 'shrink',
      act: 'shrinking-it',
      title: 'Shrinking it',
      can: 'Say how sharing keys and values across heads, and the other attacks, shrink the cache',
    },
  ],
  allRight: {
    suggest: 'the-bill',
    note: 'You got all four, so the first three acts will be familiar: start at Act 4, where the memory bill comes in, or go straight to Check yourself at the end.',
  },
}

export default config
