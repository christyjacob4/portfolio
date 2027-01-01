import type { StoryConfig } from '../levels'

// Skills (one per act) for "Kubernetes: Zero to One".
// Plan: docs/story-blog/plans/kubernetes.md
const config: StoryConfig = {
  slug: 'kubernetes',
  skills: [
    {
      id: 'desired-state',
      act: 'say-what-should-be-true',
      title: 'Say what should be true',
      can: 'Explain desired state and the loop that keeps the cluster matching it',
    },
    {
      id: 'control-plane',
      act: 'the-deciders',
      title: 'The deciders',
      can: 'Name each control-plane part and say its one job',
    },
    {
      id: 'node-parts',
      act: 'the-hands',
      title: 'The hands on every machine',
      can: 'Name what runs on every machine and say its one job',
    },
    {
      id: 'trace',
      act: 'follow-one-request',
      title: 'Follow one request',
      can: 'Trace kubectl apply from the command line to a running container',
    },
    {
      id: 'manifest',
      act: 'your-first-pod',
      title: 'Your first pod',
      can: 'Read and write a Pod manifest, and pick the kubectl command for a goal',
    },
    {
      id: 'deployments',
      act: 'deployments',
      title: 'Deployments',
      can: 'Predict what a Deployment does when a pod or a machine dies, or the image changes',
    },
    {
      id: 'services',
      act: 'services',
      title: 'Services',
      can: 'Say why pods need a Service in front of them, and how it finds them',
    },
  ],
  allRight: {
    suggest: 'follow-one-request',
    note: 'You got all four, so the parts will be familiar: start at Act 4 and follow one request, or go straight to Check yourself at the end.',
  },
}

export default config
