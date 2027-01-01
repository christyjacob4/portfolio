'use client'

// Acts 2 to 5: make one mistake in one file, and see what Postgres says.
// Every message here was recorded from a real run (see example.ts).

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, recordedLines, Term, type TermLine } from './Shared'
import { FILE_PATH, MISTAKES, type Mistake } from './example'

export type Lab = 'c' | 'sql' | 'control' | 'make' | 'types'

const LAB_IDS: Record<Lab, string[]> = {
  c: ['magic', 'info', 'info_exported'],
  sql: ['symbol', 'sqlname'],
  control: ['version', 'libname'],
  make: ['nocontrol', 'nodata'],
  types: ['ret_int', 'ret_crash'],
}

function Change({ m }: { m: Mistake }) {
  return (
    <div className="pg-change" role="group" aria-label={`The change, in ${FILE_PATH[m.file]}`}>
      <p className="pg-change__file">{FILE_PATH[m.file]}</p>
      <div className="pg-change__line is-del">
        <span className="pg-change__sign" aria-hidden="true">
          −
        </span>
        <span className="pg-change__text">{m.before}</span>
        <span className="sb-visually-hidden"> (removed)</span>
      </div>
      <div className={cx('pg-change__line', m.after === null ? 'is-gone' : 'is-add')}>
        <span className="pg-change__sign" aria-hidden="true">
          {m.after === null ? '' : '+'}
        </span>
        <span className="pg-change__text">{m.after === null ? 'the line is deleted' : m.after}</span>
        <span className="sb-visually-hidden"> (added)</span>
      </div>
    </div>
  )
}

/** One change, one real result. The reader picks which mistake to make. */
export function MistakeLab({ lab, title = 'psql' }: { lab: Lab; title?: string }) {
  const ids = LAB_IDS[lab]
  const [id, setId] = useState(ids[0])
  const m = MISTAKES[id]
  const lines: TermLine[] = m.runs.flatMap((r) => recordedLines(r.cmd, r.out))
  if (m.log) lines.push({ kind: 'note', text: `In the server’s own log:  ${m.log}` })
  return (
    <div className="pg-lab">
      <Chips
        label="Which mistake to make"
        value={id}
        onChange={setId}
        options={ids.map((x) => ({ value: x, label: MISTAKES[x].label }))}
      />
      <Change m={m} />
      <Term title={title} kind="recorded" lines={lines} />
      <p className="pg-lab__says">{m.says}</p>
    </div>
  )
}
