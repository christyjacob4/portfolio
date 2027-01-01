import type { StoryConfig } from '../levels'

// Skills (one per act) for "Mixture of Experts".
// Plan: docs/story-blog/plans/mixture-of-experts.md
const config: StoryConfig = {
  slug: 'mixture-of-experts',
  skills: [
    {
      id: 'dense',
      act: 'paying-for-everything',
      title: 'Paying for everything',
      can: 'Say why the parameters and the cost per token rise together in an ordinary model',
    },
    {
      id: 'sparse',
      act: 'using-part-of-it',
      title: 'Using part of it',
      can: 'Explain conditional computation and work out a sparse model’s parameters held and used per token',
    },
    {
      id: 'router',
      act: 'the-router',
      title: 'The router',
      can: 'Run a router by hand: scores, top-k, renormalise, combine',
    },
    {
      id: 'collapse',
      act: 'favourites',
      title: 'Favourites',
      can: 'Explain why routers collapse onto a few experts, and how the balancing loss and capacity limits prevent it',
    },
    {
      id: 'switch',
      act: 'one-expert-per-token',
      title: 'One expert per token',
      can: 'Say what the Switch Transformer simplified and why one expert per token works',
    },
    {
      id: 'travel',
      act: 'tokens-that-travel',
      title: 'Tokens that travel',
      can: 'Trace how tokens reach experts that live on different devices, and why uneven routing slows everything',
    },
    {
      id: 'designs',
      act: 'reading-real-designs',
      title: 'Reading real designs',
      can: 'Read a modern design (Mixtral, DeepSeek) and work out its total and active parameters',
    },
    {
      id: 'catch',
      act: 'the-catch',
      title: 'The catch',
      can: 'Name what a sparse model costs: memory, training stability and fine-tuning',
    },
  ],
  allRight: {
    suggest: 'the-router',
    note: 'You got all four, so the first two acts will be familiar: start at Act 3, or go straight to Check yourself at the end.',
  },
}

export default config
