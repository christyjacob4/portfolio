'use client'

// Act 7: a terminal that only pretends (it says so), and the Dockerfile read
// step by step.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Term, recordedLines, type TermLine } from './Shared'
import { CREATE_OK, SELECT_OK } from './example'

type Cmd = { prompt: string; cmd: string; out: string; why: string }

const CMDS: Cmd[] = [
  {
    prompt: '$',
    cmd: 'docker compose up -d --build',
    out: ` ✔ Network hello_world_default       Created
 ✔ Container hello_world-postgres-1  Started`,
    why: 'Builds the image from the Dockerfile, which compiles and installs the extension, then starts a Postgres server from it.',
  },
  {
    prompt: '$',
    cmd: 'docker compose ps',
    out: `NAME                     IMAGE                  COMMAND                  SERVICE    CREATED          STATUS          PORTS
hello_world-postgres-1   hello_world-postgres   "docker-entrypoint.s…"   postgres   14 seconds ago   Up 14 seconds   5432/tcp`,
    why: 'Checks that the server is up.',
  },
  {
    prompt: '$',
    cmd: 'docker compose exec postgres psql',
    out: `psql (17.5)
Type "help" for help.
`,
    why: 'Opens a psql session inside the container. From here on the prompt belongs to Postgres.',
  },
  {
    prompt: 'root=#',
    cmd: CREATE_OK.cmd,
    out: CREATE_OK.out,
    why: 'Runs the control file, then the SQL script, and checks the library.',
  },
  {
    prompt: 'root=#',
    cmd: SELECT_OK.cmd,
    out: SELECT_OK.out,
    why: 'Calls the C function.',
  },
  {
    prompt: 'root=#',
    cmd: '\\q',
    out: '',
    why: 'Leaves psql.',
  },
  {
    prompt: '$',
    cmd: 'docker compose down',
    out: ` ✔ Container hello_world-postgres-1  Removed
 ✔ Network hello_world_default       Removed`,
    why: 'Stops and removes the container. The image stays, so the next start is quick.',
  },
]

/** A terminal that plays the commands one at a time. Nothing is run. */
export function PretendTerminal() {
  const [n, setN] = useState(0)
  const done = CMDS.slice(0, n)
  const next = CMDS[n]
  const lines: TermLine[] = done.flatMap((c) => recordedLines(c.cmd, c.out, c.prompt))
  return (
    <div className="pg-pretend">
      <Term title="Terminal" kind="simulated" lines={lines.length ? lines : [{ kind: 'note', text: 'Press the button to type the first command.' }]} className="pg-pretend__term" />
      <div className="pg-pretend__bar">
        {next ? (
          <>
            <button type="button" className="sb-btn" onClick={() => setN(n + 1)}>
              Run <code>{next.cmd}</code>
            </button>
            <p className="pg-pretend__why">{next.why}</p>
          </>
        ) : (
          <>
            <p className="pg-pretend__why">That is the whole run.</p>
            <button type="button" className="sb-btn sb-btn--quiet" onClick={() => setN(0)}>
              Start over
            </button>
          </>
        )}
      </div>
    </div>
  )
}

type G = { id: string; lines: string[]; title: string; adds: string[]; note?: string }

const GROUPS: G[] = [
  {
    id: 'from',
    lines: ['ARG PG_MAJOR=17', 'FROM postgres:$PG_MAJOR', 'ARG PG_MAJOR'],
    title: 'Start from the official image',
    adds: ['the Postgres 17 server', 'psql'],
    note: 'No compiler and no server headers yet.',
  },
  {
    id: 'copy',
    lines: ['COPY . /tmp/pg_hello_world', 'WORKDIR /tmp/pg_hello_world'],
    title: 'Bring the four files in',
    adds: ['src/hello_world.c', 'sql/hello_world--0.0.1.sql', 'hello_world.control', 'Makefile'],
  },
  {
    id: 'tools',
    lines: [
      'RUN apt-get update && \\',
      '    apt-get install -y --no-install-recommends \\',
      '            build-essential \\',
      '            postgresql-server-dev-$PG_MAJOR && \\',
    ],
    title: 'Install what a build needs',
    adds: ['a C compiler and make (build-essential)', 'Postgres 17 header files, pg_config and PGXS (postgresql-server-dev-17)'],
    note: 'The headers have to be for the same major version as the server that will load the library.',
  },
  {
    id: 'make',
    lines: ['    make clean && \\', '    make OPTFLAGS="" && \\'],
    title: 'Build',
    adds: ['src/hello_world.o', 'hello_world.so, in the source folder'],
  },
  {
    id: 'install',
    lines: ['    make install && \\'],
    title: 'Install',
    adds: ['hello_world.so, in Postgres’s library folder', 'hello_world.control, in the extension folder', 'hello_world--0.0.1.sql, in the extension folder'],
    note: 'Now Postgres can find them.',
  },
  {
    id: 'chmod',
    lines: ['    chmod -R 777 /tmp/pg_hello_world'],
    title: 'Open up the source folder',
    adds: ['write access to the source folder for every user'],
  },
]

/** The Dockerfile, a step at a time, with what the container holds after each. */
export function DockerfileSteps() {
  const [id, setId] = useState('tools')
  const idx = GROUPS.findIndex((g) => g.id === id)
  const g = GROUPS[idx]
  return (
    <div className="pg-docker">
      <div className="pg-docker__file" role="group" aria-label="Dockerfile">
        {GROUPS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className={cx('pg-docker__grp', i === idx && 'is-on', i < idx && 'is-past')}
            onClick={() => setId(x.id)}
            aria-pressed={i === idx}
          >
            <span className="pg-docker__n">{i + 1}</span>
            <span className="pg-docker__code">
              {x.lines.map((l, j) => (
                <span key={j}>{l}</span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="pg-docker__after" aria-live="polite">
        <p className="pg-docker__title">
          {idx + 1}. {g.title}
        </p>
        <p className="pg-docker__cap">Adds to the container</p>
        <ul>
          {g.adds.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        {g.note ? <p className="pg-docker__note">{g.note}</p> : null}
        <p className="pg-docker__cap">Already there</p>
        <p className="pg-docker__there">
          {GROUPS.slice(0, idx)
            .flatMap((x) => x.adds)
            .join(' · ') || 'nothing yet'}
        </p>
      </div>
    </div>
  )
}

