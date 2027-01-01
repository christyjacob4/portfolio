'use client'

// Act 3: the CREATE FUNCTION statement, part by part, and what each part has
// to agree with.

import React, { useState } from 'react'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { Code } from './Shared'
import { type FileId } from './example'

type SqlPart = {
  id: string
  text: string
  says: string
  /** The place in another file it has to agree with. */
  partner: { file: FileId; lines: number[]; path: string } | null
  agree: string
  /** Does Postgres check this when the script runs? */
  checked: 'yes' | 'no' | 'na'
  checkNote: string
}

const SQL_PARTS: SqlPart[] = [
  {
    id: 'name',
    text: 'hello_world()',
    says: 'is the name SQL users type, and the arguments they pass. There are none here.',
    partner: null,
    agree: 'Nothing. It is your choice of name, and the C file never sees it.',
    checked: 'na',
    checkNote: 'Free choice.',
  },
  {
    id: 'returns',
    text: 'RETURNS text',
    says: 'is the type the SQL side expects to get back.',
    partner: { file: 'c', lines: [11], path: 'src/hello_world.c' },
    agree: 'The C function has to really return that type. Here, a text value.',
    checked: 'no',
    checkNote: 'Not checked. A wrong type is found out when the function runs, if at all.',
  },
  {
    id: 'path',
    text: "'MODULE_PATHNAME'",
    says: 'is the library. It is a placeholder: when the script runs, Postgres swaps it for the path in the control file.',
    partner: { file: 'control', lines: [4], path: 'hello_world.control' },
    agree: 'The control file’s module_pathname, which has to name the library that make builds.',
    checked: 'yes',
    checkNote: 'Checked while CREATE EXTENSION runs: the library has to open.',
  },
  {
    id: 'symbol',
    text: "'hello_world'",
    says: 'is the symbol: the name of the function inside the library.',
    partner: { file: 'c', lines: [7, 9], path: 'src/hello_world.c' },
    agree: 'The C function’s name, letter for letter. It appears twice in the C file.',
    checked: 'yes',
    checkNote: 'Checked while CREATE EXTENSION runs: the name has to be found in the library.',
  },
  {
    id: 'lang',
    text: 'LANGUAGE C',
    says: 'tells Postgres that the pair after AS is a library and a symbol, not SQL text to run.',
    partner: null,
    agree: 'Nothing in your files. It selects how Postgres reads the AS pair.',
    checked: 'na',
    checkNote: 'A switch, not a promise.',
  },
  {
    id: 'flags',
    text: 'IMMUTABLE STRICT',
    says: 'are two promises to the query planner: the same input gives the same output, and a NULL argument means a NULL result.',
    partner: null,
    agree: 'Your C code has to keep them. Nothing else in the files states them again.',
    checked: 'no',
    checkNote: 'Not checked. Postgres trusts you.',
  },
]

/** The statement as parts you can open. Inside a <Pick> it asks which part. */
export function SqlLine() {
  const pick = usePick()
  const [open, setOpen] = useState('symbol')
  const active = pick ? (pick.resolved ? pick.answer[0] : null) : open
  const part = SQL_PARTS.find((p) => p.id === active) ?? null
  const byId = (id: string) => SQL_PARTS.find((p) => p.id === id)!

  const btn = (id: string) => {
    const p = byId(id)
    const selected = pick ? pick.selected.includes(id) : open === id
    const wrong = pick?.wrong.includes(id)
    const isAnswer = pick?.resolved && pick.answer.includes(id)
    return (
      <button
        type="button"
        className={cx('pg-sqlpart', selected && 'is-selected', wrong && 'is-wrong', isAnswer && 'is-answer')}
        onClick={() => (pick ? pick.pick(id) : setOpen(id))}
        disabled={wrong || (pick?.resolved ?? false)}
        aria-pressed={selected}
      >
        {p.text}
      </button>
    )
  }

  return (
    <div className="pg-sql">
      <p className="pg-sql__file">sql/hello_world--0.0.1.sql</p>
      <div className="pg-sql__stmt">
        <div>
          <span className="pg-sql__kw">CREATE OR REPLACE FUNCTION</span> {btn('name')}
        </div>
        <div>{btn('returns')}</div>
        <div>
          <span className="pg-sql__kw">AS</span> {btn('path')}, {btn('symbol')}
        </div>
        <div>
          {btn('lang')} {btn('flags')};
        </div>
      </div>
      {part ? (
        <div className="pg-sql__detail" aria-live="polite">
          <p className="pg-sql__says">
            <code>{part.text}</code> {part.says}
          </p>
          <div className="pg-sql__agree">
            <p className="pg-sql__label">Has to agree with</p>
            <p>{part.agree}</p>
            {part.partner ? (
              <div className="pg-sql__partner">
                <p className="pg-sql__path">{part.partner.path}</p>
                <Code file={part.partner.file} only={part.partner.lines} lit={part.partner.lines} numbers />
              </div>
            ) : null}
          </div>
          <p className={cx('pg-sql__check', `is-${part.checked}`)}>
            <i aria-hidden="true" />
            {part.checkNote}
          </p>
        </div>
      ) : (
        <p className="pg-sql__hint">Click a part of the statement to see what it has to agree with.</p>
      )}
    </div>
  )
}
