'use client'

// Act 5: the Makefile, and what make and make install do with the files.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, Code } from './Shared'
import { LIB_DIR, SHARE_DIR } from './example'

type Var = 'EXTENSION' | 'MODULE_big' | 'DATA' | 'OBJS' | 'PG_CONFIG' | 'PGXS'
type Edge = 'compile' | 'link' | 'lib' | 'control' | 'script'
type Phase = 'make' | 'install'

/** Which arrows each Makefile line steers. */
const STEERS: Record<Var, Edge[]> = {
  EXTENSION: ['control'],
  MODULE_big: ['link', 'lib'],
  DATA: ['script'],
  OBJS: ['compile', 'link'],
  PG_CONFIG: ['lib', 'control', 'script'],
  PGXS: ['compile', 'link', 'lib', 'control', 'script'],
}
const LINE_OF: Record<Var, number> = { EXTENSION: 1, MODULE_big: 2, DATA: 3, OBJS: 4, PG_CONFIG: 5, PGXS: 6 }

const SAYS: Record<Var, React.ReactNode> = {
  EXTENSION: (
    <>
      The extension’s name. PGXS adds <code>.control</code> to it and copies that file into the extension folder.
    </>
  ),
  MODULE_big: (
    <>
      The name of the library to build. PGXS links everything in <code>OBJS</code> into <code>hello_world.so</code> and copies it to the library folder.
    </>
  ),
  DATA: (
    <>
      Extra files to copy into the extension folder. Here, the SQL script. A file left off this list is never installed.
    </>
  ),
  OBJS: (
    <>
      The compiled pieces to link. Each <code>.o</code> is made from the <code>.c</code> of the same name by a rule PGXS already has.
    </>
  ),
  PG_CONFIG: (
    <>
      The program that knows where this Postgres lives: its header files, its library folder, its share folder.
    </>
  ),
  PGXS: (
    <>
      Asks <code>pg_config --pgxs</code> for the path of Postgres’s own makefile and includes it. The rules for <code>make</code>, <code>make install</code> and <code>make installcheck</code> all come from there.
    </>
  ),
}

function EdgeLabel({ edge, steered, phase, children, wide }: { edge: Edge; steered: Edge[]; phase: Phase; children: React.ReactNode; wide?: boolean }) {
  const on = steered.includes(edge)
  const buildEdge = edge === 'compile' || edge === 'link'
  const active = buildEdge ? true : phase === 'install'
  return (
    <span className={cx('pg-edge', on && 'is-on', !active && 'is-idle', wide && 'is-wide')}>
      <span className="pg-edge__label">{children}</span>
      <span className="pg-edge__line" aria-hidden="true" />
    </span>
  )
}

function Node({ name, where, exists, lit }: { name: string; where?: string; exists: boolean; lit?: boolean }) {
  return (
    <span className={cx('pg-node', !exists && 'is-not-yet', lit && 'is-lit')}>
      <code>{name}</code>
      {where ? <small>{where}</small> : null}
    </span>
  )
}

/** The Makefile on the left, and what each line sets moving on the right. */
export function BuildPicture() {
  const [v, setV] = useState<Var>('MODULE_big')
  const [phase, setPhase] = useState<Phase>('install')
  const steered = STEERS[v]
  const installed = phase === 'install'
  const lines = [
    'EXTENSION = hello_world',
    'MODULE_big = hello_world',
    'DATA = sql/hello_world--0.0.1.sql',
    'OBJS = src/hello_world.o',
    'PG_CONFIG = pg_config',
    'PGXS := $(shell $(PG_CONFIG) --pgxs)',
    'include $(PGXS)',
  ]
  return (
    <div className="pg-build">
      <div className="pg-build__top">
        <div className="pg-build__make">
          <p className="pg-build__cap">Makefile: pick a line</p>
          <div className="pg-build__lines" role="group" aria-label="Makefile lines">
            {lines.map((text, i) => {
              const key = (Object.keys(LINE_OF) as Var[]).find((k) => LINE_OF[k] === i + 1)
              const isInclude = i === 6
              return key ? (
                <button
                  key={i}
                  type="button"
                  className={cx('pg-build__line', v === key && 'is-on')}
                  onClick={() => setV(key)}
                  aria-pressed={v === key}
                >
                  <span className="pg-code__n">{i + 1}</span>
                  <span>{text}</span>
                </button>
              ) : (
                <div key={i} className={cx('pg-build__line is-plain', isInclude && v === 'PGXS' && 'is-on')}>
                  <span className="pg-code__n">{i + 1}</span>
                  <span>{text}</span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="pg-build__says" aria-live="polite">
          <p className="pg-build__cap">
            <code>{v}</code> means
          </p>
          <p>{SAYS[v]}</p>
        </div>
      </div>

      <div className="pg-build__phase">
        <Chips
          label="How far has the build gone"
          value={phase}
          onChange={setPhase}
          options={[
            { value: 'make', label: 'After make' },
            { value: 'install', label: 'After make install' },
          ]}
        />
      </div>

      <div className="pg-flow" role="group" aria-label="Where each file goes">
        <div className="pg-flow__row">
          <Node name="hello_world.c" where="in src/" exists lit={steered.includes('compile')} />
          <EdgeLabel edge="compile" steered={steered} phase={phase}>compile</EdgeLabel>
          <Node name="hello_world.o" where="in src/" exists />
          <EdgeLabel edge="link" steered={steered} phase={phase}>link</EdgeLabel>
          <Node name="hello_world.so" where="in the source folder" exists />
          <EdgeLabel edge="lib" steered={steered} phase={phase}>copy</EdgeLabel>
          <Node name="hello_world.so" where="in the library folder" exists={installed} lit={installed && steered.includes('lib')} />
        </div>
        <div className="pg-flow__row">
          <Node name="hello_world.control" where="in the source folder" exists />
          <EdgeLabel edge="control" steered={steered} phase={phase} wide>copy</EdgeLabel>
          <Node name="hello_world.control" where="in the extension folder" exists={installed} lit={installed && steered.includes('control')} />
        </div>
        <div className="pg-flow__row">
          <Node name="hello_world--0.0.1.sql" where="in sql/" exists />
          <EdgeLabel edge="script" steered={steered} phase={phase} wide>copy</EdgeLabel>
          <Node name="hello_world--0.0.1.sql" where="in the extension folder" exists={installed} lit={installed && steered.includes('script')} />
        </div>
      </div>

      <div className="pg-build__cmds">
        <p className="pg-build__cap">{installed ? 'What make install runs' : 'What make runs'}</p>
        {installed ? (
          <Code
            numbers={false}
            lines={[
              `install -c -m 755 hello_world.so '${LIB_DIR}/'`,
              `install -c -m 644 ./hello_world.control '${SHARE_DIR}/extension/'`,
              `install -c -m 644 ./sql/hello_world--0.0.1.sql '${SHARE_DIR}/extension/'`,
            ]}
          />
        ) : (
          <Code
            numbers={false}
            lines={[
              'gcc … -c -o src/hello_world.o src/hello_world.c',
              'gcc … -shared -o hello_world.so src/hello_world.o …',
            ]}
          />
        )}
      </div>
    </div>
  )
}
