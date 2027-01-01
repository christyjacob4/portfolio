'use client'

// Act 4: what each line of the control file is for, and how its version picks
// the name of the SQL file Postgres goes looking for.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, recordedLines, Term } from './Shared'
import {
  CONTROL_LINES,
  NAME_RESULTS,
  type ControlState,
  type DiskState,
} from './example'

const NOTES: { who: string; says: React.ReactNode }[] = [
  { who: 'nobody', says: 'A comment. Postgres skips it.' },
  { who: 'psql', says: <>Shown as the description by <code>\dx</code>.</> },
  {
    who: 'CREATE EXTENSION',
    says: (
      <>
        The version to install. It decides which script to run: <code>hello_world--0.0.1.sql</code>.
      </>
    ),
  },
  {
    who: 'CREATE FUNCTION',
    says: (
      <>
        What <code>MODULE_PATHNAME</code> turns into. <code>$libdir</code> is the folder Postgres keeps its libraries in.
      </>
    ),
  },
  { who: 'ALTER EXTENSION', says: 'Whether the extension may be moved to another schema later.' },
]

/** The control file, one line at a time, with who reads it. */
export function ControlLines() {
  return (
    <div className="pg-ctl">
      <p className="pg-ctl__file">hello_world.control</p>
      <ol className="pg-ctl__rows">
        {CONTROL_LINES.map((line, i) => (
          <li key={i} className="pg-ctl__row">
            <div className={cx('pg-ctl__line', i === 0 && 'is-comment')}>
              <span className="pg-code__n">{i + 1}</span>
              <span>{line}</span>
            </div>
            <span className="pg-ctl__note">
              <span className="pg-ctl__who">{NOTES[i].who}</span>
              <span>{NOTES[i].says}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** The version in the control file, joined to the name, is the file Postgres wants. */
export function NameBuilder() {
  const [control, setControl] = useState<ControlState>('0.0.1')
  const [disk, setDisk] = useState<DiskState>('0.0.1')
  const wanted = control === 'none' ? null : `hello_world--${control}.sql`
  const files: { name: string; kind: 'control' | 'script' }[] = []
  if (control !== 'none') files.push({ name: 'hello_world.control', kind: 'control' })
  if (disk !== 'none') files.push({ name: `hello_world--${disk}.sql`, kind: 'script' })
  const out = NAME_RESULTS[control][disk]
  const lines = recordedLines('CREATE EXTENSION hello_world;', out)
  const found = wanted ? files.some((f) => f.name === wanted) : false
  return (
    <div className="pg-name">
      <div className="pg-name__controls">
        <div>
          <p className="pg-name__cap">hello_world.control says</p>
          <Chips
            label="The control file"
            value={control}
            onChange={setControl}
            options={[
              { value: '0.0.1', label: "default_version = '0.0.1'" },
              { value: '0.0.2', label: "default_version = '0.0.2'" },
              { value: 'none', label: 'not installed' },
            ]}
          />
        </div>
        <div>
          <p className="pg-name__cap">The script that was installed</p>
          <Chips
            label="The script in the extension folder"
            value={disk}
            onChange={setDisk}
            options={[
              { value: '0.0.1', label: '…--0.0.1.sql' },
              { value: '0.0.2', label: '…--0.0.2.sql' },
              { value: 'none', label: 'none' },
            ]}
          />
        </div>
      </div>

      <div className="pg-name__build" aria-label="How the file name is built">
        <span className="pg-name__piece is-ext">hello_world</span>
        <span className="pg-name__glue">--</span>
        <span className={cx('pg-name__piece is-ver', control === 'none' && 'is-off')}>{control === 'none' ? '?' : control}</span>
        <span className="pg-name__glue">.sql</span>
        <span className="pg-name__eq" aria-hidden="true">
          →
        </span>
        <span className={cx('pg-name__want', found && 'is-found', wanted && !found && 'is-missing')}>
          {wanted ?? 'no control file, so nothing to look for'}
        </span>
      </div>

      <div className="pg-name__folder">
        <p className="pg-name__cap">In the extension folder</p>
        {files.length ? (
          <ul>
            {files.map((f) => (
              <li key={f.name} className={cx(f.name === wanted && 'is-found')}>
                <code>{f.name}</code>
                {f.name === wanted ? <span>found</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="pg-name__empty">nothing named hello_world</p>
        )}
      </div>

      <Term title="psql" kind="recorded" lines={lines} />
    </div>
  )
}
