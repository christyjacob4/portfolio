import type { StoryConfig } from '../levels'

// Skills (one per act) for "Attention Is All You Need".
// Plan: docs/story-blog/plans/attention-is-all-you-need.md
const config: StoryConfig = {
  slug: 'attention-is-all-you-need',
  skills: [
    {
      id: 'ceiling',
      act: 'the-telephone-game',
      title: 'The telephone game',
      can: 'Say why a model that reads one word at a time hits a ceiling, in memory and in speed',
    },
    {
      id: 'attention',
      act: 'looking-instead-of-remembering',
      title: 'Looking instead of remembering',
      can: "Compute one word's attention by hand: scores, scale, softmax, weighted sum",
    },
    {
      id: 'qkv',
      act: 'asking-offering-giving',
      title: 'Asking, offering, giving',
      can: 'Say why queries, keys and values are three different things, and why the scores are scaled',
    },
    {
      id: 'heads',
      act: 'several-questions-at-once',
      title: 'Several questions at once',
      can: 'Say what several heads buy that one head cannot',
    },
    {
      id: 'position',
      act: 'the-shuffle-test',
      title: 'The shuffle test',
      can: 'Show that attention alone cannot see word order, and how position is added back',
    },
    {
      id: 'block',
      act: 'one-block-six-times',
      title: 'One block, six times',
      can: 'Trace a word through one encoder block and say what each part is for',
    },
    {
      id: 'mask',
      act: 'hiding-the-future',
      title: 'Hiding the future',
      can: 'Say what the causal mask hides and why training can still run every position at once',
    },
    {
      id: 'designs',
      act: 'take-it-apart-again',
      title: 'Take it apart again',
      can: 'Tell encoder-only, decoder-only and encoder-decoder models apart by what they can do',
    },
  ],
  allRight: {
    suggest: 'asking-offering-giving',
    note: 'You got all four, so the first two acts will be familiar: start at Act 3, or go straight to Check yourself at the end.',
  },
}

export default config
