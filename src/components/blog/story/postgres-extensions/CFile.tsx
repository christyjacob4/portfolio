'use client'

// Act 2: the C file, read line by line; one box for every value (Datum); and
// what a piece of text looks like in memory.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { usePointed, usePoint } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { Chips, Code } from './Shared'
import { GREETING, TEXT_LEN, TEXT_SIZE, VARHDRSZ } from './example'

type Part = {
  key: string
  lit: number[]
  title: string
  kicker: string
  body: React.ReactNode
}

const PARTS: Part[] = [
  {
    key: 'c:inc',
    lit: [1, 2, 3],
    title: 'Borrow from Postgres',
    kicker: 'Three headers',
    body: (
      <dl className="pg-defs">
        <dt>postgres.h</dt>
        <dd>basic types and macros</dd>
        <dt>fmgr.h</dt>
        <dd>how functions are called</dd>
        <dt>utils/builtins.h</dt>
        <dd>helpers like cstring_to_text()</dd>
      </dl>
    ),
  },
  {
    key: 'c:magic',
    lit: [5],
    title: 'A stamp on the library',
    kicker: 'PG_MODULE_MAGIC',
    body: (
      <>
        <div className="pg-stamp" role="group" aria-label="What the stamp records, for a PostgreSQL 17 build">
          <span>
            <b>17</b> major version
          </span>
          <span>
            <b>100</b> most arguments
          </span>
          <span>
            <b>32</b> most index columns
          </span>
          <span>
            <b>64</b> longest name
          </span>
        </div>
        <p className="pg-panel__note">
          The server compares this block, byte for byte, with its own. If anything differs, it refuses the library.
        </p>
      </>
    ),
  },
  {
    key: 'c:info',
    lit: [7],
    title: 'A note on how to call it',
    kicker: 'PG_FUNCTION_INFO_V1',
    body: (
      <>
        <Code
          numbers={false}
          lines={[
            'Datum hello_world(PG_FUNCTION_ARGS);',
            'const Pg_finfo_record *',
            'pg_finfo_hello_world(void)  // returns { 1 }',
          ]}
        />
        <p className="pg-panel__note">
          The macro writes a second, tiny function next to yours. Postgres calls it to learn the calling convention (version 1). It also makes your function visible from outside the library.
        </p>
      </>
    ),
  },
  {
    key: 'c:sig',
    lit: [9, 10, 12],
    title: 'Every function has this shape',
    kicker: 'Datum f(PG_FUNCTION_ARGS)',
    body: (
      <>
        <Code
          numbers={false}
          lines={['PG_FUNCTION_ARGS  →  FunctionCallInfo fcinfo', 'Datum  →  one machine word (8 bytes)']}
        />
        <p className="pg-panel__note">
          The arguments arrive in one struct, <code>fcinfo</code>. The answer leaves as one <code>Datum</code>. Whatever the SQL types are, the C signature does not change.
        </p>
      </>
    ),
  },
  {
    key: 'c:body',
    lit: [11],
    title: 'Make a value, hand back its address',
    kicker: 'cstring_to_text, PG_RETURN_TEXT_P',
    body: (
      <>
        <Code
          numbers={false}
          lines={[
            '// a copy, in Postgres’s own format',
            'text *t = cstring_to_text("Hello…");',
            '// what PG_RETURN_TEXT_P does',
            'return PointerGetDatum(t);',
          ]}
        />
        <p className="pg-panel__note">
          A text value is too big for the box, so the box holds its address.
        </p>
      </>
    ),
  },
]

/** The C file with the line under discussion lit, and what that line really is. */
export function CFileReader() {
  const { step } = useStep(0)
  const pointed = usePointed()
  const hover = pointed ? PARTS.findIndex((p) => p.key === pointed) : -1
  const i = hover >= 0 ? hover : Math.min(step, PARTS.length - 1)
  const part = PARTS[i]
  return (
    <div className="pg-cread">
      <div className="pg-cread__file">
        <p className="pg-cread__name">src/hello_world.c</p>
        <Code file="c" lit={part.lit} faded soft />
      </div>
      <div className="pg-panel" key={part.key} aria-live="polite">
        <p className="pg-panel__kicker">{part.kicker}</p>
        <p className="pg-panel__title">{part.title}</p>
        {part.body}
      </div>
    </div>
  )
}

/** One box for every value. */
export function DatumBoxes() {
  type K = 'int' | 'bool' | 'text'
  const [k, setK] = useState<K>('text')
  const info: Record<K, { sql: string; box: string; direct: boolean; note: string }> = {
    int: { sql: '42', box: '42', direct: true, note: 'A whole number is small enough to sit inside the box.' },
    bool: { sql: 'true', box: '1', direct: true, note: 'So is a yes or no.' },
    text: {
      sql: `'${GREETING}'`,
      box: 'an address',
      direct: false,
      note: 'Text can be any length, so it cannot sit inside the box. The box holds the address of the text.',
    },
  }
  const v = info[k]
  return (
    <div className="pg-datum">
      <Chips
        label="Which SQL value"
        value={k}
        onChange={setK}
        options={[
          { value: 'int', label: 'an integer' },
          { value: 'bool', label: 'a boolean' },
          { value: 'text', label: 'text' },
        ]}
      />
      <div className="pg-datum__row">
        <div className="pg-datum__sql">
          <span className="pg-datum__cap">The SQL value</span>
          <code>{v.sql}</code>
        </div>
        <span className="pg-datum__arrow" aria-hidden="true">
          →
        </span>
        <div className={cx('pg-datum__box', !v.direct && 'is-ptr')}>
          <span className="pg-datum__cap">The Datum: one box, 8 bytes</span>
          <code>{v.box}</code>
        </div>
        {!v.direct ? (
          <>
            <span className="pg-datum__arrow" aria-hidden="true">
              →
            </span>
            <div className="pg-datum__far">
              <span className="pg-datum__cap">Somewhere else in memory</span>
              <code>the text, {TEXT_LEN} characters</code>
            </div>
          </>
        ) : null}
      </div>
      <p className="pg-datum__note">{v.note}</p>
      <p className="pg-datum__note pg-datum__note--same">
        The function’s signature is <code>Datum f(PG_FUNCTION_ARGS)</code> either way.
      </p>
    </div>
  )
}

/** What a piece of text is made of in memory, in C and in Postgres. */
export function TextBytes() {
  const [mode, setMode] = useState<'c' | 'pg'>('c')
  const chars = GREETING.split('')
  return (
    <div className="pg-bytes">
      <Segmented
        label="Which format"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'c', label: 'A C string' },
          { value: 'pg', label: 'A Postgres text value' },
        ]}
      />
      <div
        className="pg-bytes__row"
        role="img"
        aria-label={
          mode === 'c'
            ? `A C string: ${TEXT_LEN} characters followed by a zero byte that marks the end.`
            : `A Postgres text value: a 4-byte length header holding ${TEXT_SIZE}, then ${TEXT_LEN} characters, and no zero byte.`
        }
      >
        {mode === 'pg' ? (
          <span className="pg-byte pg-byte--head" title="length header">
            {TEXT_SIZE}
          </span>
        ) : null}
        {chars.map((c, j) => (
          <span key={j} className="pg-byte">
            {c === ' ' ? ' ' : c}
          </span>
        ))}
        {mode === 'c' ? <span className="pg-byte pg-byte--nul">\0</span> : null}
      </div>
      <p className="pg-bytes__note">
        {mode === 'c' ? (
          <>
            C finds the end by walking until it meets a zero byte. The string is {TEXT_LEN} characters and takes {TEXT_LEN + 1} bytes.
          </>
        ) : (
          <>
            Postgres writes the length first, a 4-byte header holding {TEXT_LEN} + {VARHDRSZ} = {TEXT_SIZE}, then the characters. Nothing guarantees a zero byte after the characters, so Postgres never looks for one. This is what <code>cstring_to_text()</code> builds.
          </>
        )}
      </p>
    </div>
  )
}
