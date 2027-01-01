import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/tokenization-letter-counting.md
const config: StoryConfig = {
  slug: 'tokenization-letter-counting',
  skills: [
    {
      id: 'pieces',
      act: 'what-arrives',
      title: 'What arrives',
      can: 'Split a word the way a tokenizer does and say what the model receives',
    },
    {
      id: 'why-pieces',
      act: 'why-cut-it-that-way',
      title: 'Why cut it that way',
      can: 'Say why models read word pieces instead of letters or whole words',
    },
    {
      id: 'sealed',
      act: 'the-sealed-box',
      title: 'The sealed box',
      can: 'Explain why a model cannot look inside a piece to find its letters',
    },
    {
      id: 'experiment',
      act: 'the-experiment',
      title: 'The experiment',
      can: 'Read the counting experiment and say what it rules out',
    },
    {
      id: 'workarounds',
      act: 'workarounds-explained',
      title: 'Workarounds, explained',
      can: 'Predict which ways of asking will help, and why',
    },
    {
      id: 'price',
      act: 'the-price-of-a-fix',
      title: 'The price of a fix',
      can: 'Weigh what a real fix would cost',
    },
  ],
  allRight: {
    suggest: 'the-experiment',
    note: 'You got all three, so the first acts will be familiar: start at Act 4, or go straight to Check yourself at the end.',
  },
}

export default config
