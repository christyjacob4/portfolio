import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/postgres-extensions.md
const config: StoryConfig = {
  slug: 'postgres-extensions',
  skills: [
    {
      id: 'four-files',
      act: 'four-files',
      title: 'Four files',
      can: 'Name the four files of an extension and say what Postgres uses each one for',
    },
    {
      id: 'c-file',
      act: 'c-that-postgres-can-call',
      title: 'C that Postgres can call',
      can: 'Read the C file: the module marker, the function declaration macro, and how a value comes in and goes out',
    },
    {
      id: 'sql-file',
      act: 'introducing-the-function',
      title: 'Introducing the function',
      can: 'Read the SQL file and say how a SQL function is tied to a C symbol',
    },
    {
      id: 'control-file',
      act: 'naming-the-package',
      title: 'Naming the package',
      can: 'Read the control file and say what CREATE EXTENSION does with it',
    },
    {
      id: 'makefile',
      act: 'building-it',
      title: 'Building it',
      can: 'Read the Makefile and say what PGXS provides and what make install copies where',
    },
    {
      id: 'trip',
      act: 'the-whole-trip',
      title: 'The whole trip',
      can: 'Trace CREATE EXTENSION and then a function call, from SQL to C and back',
    },
    {
      id: 'container',
      act: 'run-it',
      title: 'Run it',
      can: 'Build the extension and run it in a container, and say why a container is used',
    },
    {
      id: 'tests',
      act: 'keep-it-working',
      title: 'Keep it working',
      can: 'Write a regression test and read a failing one',
    },
  ],
  allRight: {
    suggest: 'the-whole-trip',
    note: 'You got all four, so the parts are familiar. The whole trip puts them in order, and the real error messages are in it.',
  },
}

export default config
