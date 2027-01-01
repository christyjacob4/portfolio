import type { StoryConfig } from '../levels'

// Skills (one per act) for "Speculative Decoding".
// Plan: docs/story-blog/plans/speculative-decoding.md
const config: StoryConfig = {
  slug: 'speculative-decoding',
  skills: [
    {
      id: 'waiting',
      act: 'a-gpu-mostly-waiting',
      title: 'A GPU that is mostly waiting',
      can: 'Say why checking several tokens costs a large model about the same as generating one',
    },
    {
      id: 'round',
      act: 'guess-then-check',
      title: 'Guess, then check',
      can: 'Trace one round of drafting and checking, and say which tokens are kept',
    },
    {
      id: 'accept',
      act: 'the-rule',
      title: 'The rule',
      can: 'Apply the acceptance rule: keep a drafted token with probability min(1, p/q)',
    },
    {
      id: 'exact',
      act: 'paying-back-the-difference',
      title: 'Paying back the difference',
      can: 'Say what is drawn after a rejection, and why the output matches the large model exactly',
    },
    {
      id: 'tokens',
      act: 'how-many-per-round',
      title: 'How many per round',
      can: 'Compute the expected tokens per round and the speed-up',
    },
    {
      id: 'drafter',
      act: 'choosing-the-guesser',
      title: 'Choosing the guesser',
      can: 'Choose a draft model and a draft length',
    },
    {
      id: 'nomodel',
      act: 'no-second-model',
      title: 'No second model',
      can: 'Explain how extra heads, a tree of guesses, or a model’s own early layers can draft',
    },
    {
      id: 'when',
      act: 'when-it-helps',
      title: 'When it helps',
      can: 'Predict when speculative decoding helps and when it does not',
    },
  ],
  allRight: {
    suggest: 'paying-back-the-difference',
    note: 'You got all four, so Acts 1, 3 and 5 can stay folded: start at Act 4, the step that makes the output exact, or go straight to Check yourself at the end.',
  },
}

export default config
