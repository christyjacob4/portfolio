import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/rlhf.md
const config: StoryConfig = {
  slug: 'rlhf',
  skills: [
    {
      id: 'continues',
      act: 'the-model-that-only-continues',
      title: 'The model that only continues',
      can: 'Say what pre-training rewards, and name the three ways that falls short',
    },
    {
      id: 'demos',
      act: 'show-it-good-answers',
      title: 'Show it good answers',
      can: 'Say what supervised fine-tuning teaches a model, and what it cannot',
    },
    {
      id: 'scorer',
      act: 'which-is-better',
      title: 'Which is better?',
      can: 'Turn comparisons into a score, and work out the chance that one answer beats another',
    },
    {
      id: 'leash',
      act: 'more-reward-on-a-leash',
      title: 'More reward, on a leash',
      can: 'Explain the objective: more reward, but stay close to the starting model, and why',
    },
    {
      id: 'ppo',
      act: 'small-safe-steps',
      title: 'Small, safe steps',
      can: 'Explain PPO’s clipped step and count the models it keeps in memory',
    },
    {
      id: 'dpo',
      act: 'straight-from-the-preferences',
      title: 'Straight from the preferences',
      can: 'Explain how DPO gets the same effect from the comparisons alone',
    },
    {
      id: 'feedback',
      act: 'feedback-from-a-model',
      title: 'Feedback from a model',
      can: 'Say what changes when a model, guided by written principles, gives the feedback',
    },
    {
      id: 'failures',
      act: 'what-still-goes-wrong',
      title: 'What still goes wrong',
      can: 'Recognise reward hacking and mode collapse, and say why evaluation is hard',
    },
  ],
  allRight: {
    suggest: 'what-still-goes-wrong',
    note: 'You got all four, so the stages are familiar. The last act is about what still goes wrong with them, and it is the best place to test yourself.',
  },
}

export default config
