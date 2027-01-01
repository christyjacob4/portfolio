'use client'

// Act 6: the whole trip. CREATE EXTENSION, then one call of the function, one
// step at a time, with the file being read and the error that step can raise.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { CALL_TIME_FAILURE, MISTAKES, type FileId } from './example'
import { FileStrip } from './Shared'

type Thing = FileId | 'cat'

type TripStep = {
  phase: 1 | 2
  who: 'Postgres' | 'Your code'
  short: string
  files: Thing[]
  detail: React.ReactNode
  pins: string[]
}

const first = (id: string) => MISTAKES[id].runs[0].out.split('\n')[0]

export const TRIP: TripStep[] = [
  {
    phase: 1,
    who: 'Postgres',
    short: 'Find the control file',
    files: ['control'],
    detail: (
      <>
        Looks in the extension folder for <code>hello_world.control</code> and reads the version (0.0.1) and the library path.
      </>
    ),
    pins: [first('nocontrol')],
  },
  {
    phase: 1,
    who: 'Postgres',
    short: 'Find and run the script',
    files: ['control', 'sql'],
    detail: (
      <>
        Builds the name <code>hello_world--0.0.1.sql</code>, swaps <code>MODULE_PATHNAME</code> for the control file’s path, and runs the statements in it.
      </>
    ),
    pins: [first('version')],
  },
  {
    phase: 1,
    who: 'Postgres',
    short: 'Open the library, check the stamp',
    files: ['c'],
    detail: (
      <>
        <code>CREATE FUNCTION</code> checks the function it is told about. It opens the library and compares the <code>PG_MODULE_MAGIC</code> stamp with its own.
      </>
    ),
    pins: [first('libname'), first('magic')],
  },
  {
    phase: 1,
    who: 'Postgres',
    short: 'Find the symbol and its note',
    files: ['c'],
    detail: (
      <>
        Looks up <code>hello_world</code> in the library, then the note that <code>PG_FUNCTION_INFO_V1</code> wrote beside it.
      </>
    ),
    pins: [first('symbol'), first('info')],
  },
  {
    phase: 1,
    who: 'Postgres',
    short: 'Record it in the catalogue',
    files: ['cat'],
    detail: (
      <>
        Writes a row to <code>pg_proc</code>: this function lives in <code>$libdir/hello_world</code> under the name <code>hello_world</code>. All of this ran in one transaction, so a failure anywhere leaves nothing behind.
      </>
    ),
    pins: [],
  },
  {
    phase: 2,
    who: 'Postgres',
    short: 'Look up the name',
    files: ['cat'],
    detail: (
      <>
        Finds <code>hello_world()</code> in <code>pg_proc</code> and reads which library and symbol it points at. No file is read.
      </>
    ),
    pins: [],
  },
  {
    phase: 2,
    who: 'Postgres',
    short: 'Load the library, once per session',
    files: ['c'],
    detail: (
      <>
        This session has not called the function yet, so it opens the library now and checks the stamp again. Every new session does the same.
      </>
    ),
    pins: [CALL_TIME_FAILURE.out],
  },
  {
    phase: 2,
    who: 'Your code',
    short: 'Call the function',
    files: ['c'],
    detail: (
      <>
        Finds the symbol and calls it with the arguments packed in <code>fcinfo</code>. This is the only step where your own code runs.
      </>
    ),
    pins: [],
  },
  {
    phase: 2,
    who: 'Postgres',
    short: 'Turn the box into a row',
    files: [],
    detail: (
      <>
        Follows the address in the returned <code>Datum</code> to the text value, and sends it to the client as one row.
      </>
    ),
    pins: [],
  },
]

const THINGS: { id: Thing; name: string }[] = [
  { id: 'control', name: 'Control file' },
  { id: 'sql', name: 'SQL file' },
  { id: 'c', name: 'Library' },
  { id: 'cat', name: 'Catalogue' },
  { id: 'make', name: 'Makefile' },
]

/** What Postgres is touching right now. The Makefile is never lit: it is not part of the trip. */
function TripStrip({ lit }: { lit: Thing[] }) {
  return (
    <div className="pg-strip pg-strip--trip is-compact" role="group" aria-label="What Postgres is working with">
      {THINGS.map((t) => (
        <div key={t.id} className={cx('pg-strip__chip', lit.includes(t.id) && 'is-lit', t.id === 'make' && 'is-never')}>
          <span className="pg-strip__name">{t.name}</span>
        </div>
      ))}
    </div>
  )
}

export function TheTrip() {
  const { step } = useStep(0)
  const i = Math.min(step, TRIP.length - 1)
  const s = TRIP[i]
  const rows = TRIP.map((t, n) => ({ t, n })).filter((r) => r.t.phase === s.phase)
  return (
    <div className="pg-trip" data-phase={s.phase}>
      <p className="pg-trip__cmd">
        <span className="pg-trip__prompt">root=#</span>
        <code>{s.phase === 1 ? 'CREATE EXTENSION hello_world;' : 'SELECT hello_world();'}</code>
      </p>
      <ol className="pg-trip__rows">
        {rows.map(({ t, n }) => (
          <li key={n} className={cx('pg-trip__row', n === i && 'is-now', n < i && 'is-done')}>
            <span className="pg-trip__n">{n + 1}</span>
            <span className="pg-trip__short">{t.short}</span>
            {t.who === 'Your code' ? <span className="pg-trip__who is-yours">Your code runs</span> : null}
          </li>
        ))}
      </ol>
      <TripStrip lit={s.files} />
      <div className="pg-trip__panel" key={i} aria-live="polite">
        <p>{s.detail}</p>
        {s.pins.length ? (
          <div className="pg-trip__pins">
            <p className="pg-trip__pinhead">If this step fails</p>
            {s.pins.map((p) => (
              <code key={p}>{p}</code>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** The four files, as buttons when inside a question ("which file is read now?"). */
export function WhichFile() {
  return <FileStrip />
}
