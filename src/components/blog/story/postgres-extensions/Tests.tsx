'use client'

// Act 8: a passing and a failing test side by side, a test the reader writes,
// and (the edge case) what STRICT does with a NULL.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, Code, recordedLines, Term, type TermLine } from './Shared'
import {
  ACTUAL_FIRST_CHANGED,
  CHANGED_GREETING,
  DIFF_OUT,
  EXPECTED_FIRST,
  EXTRA_EXPECTED,
  EXTRA_SQL,
  FAIL_OUT,
  PASS_OUT,
  STRICT_C,
  STRICT_RUNS,
  STRICT_SQL,
  type StrictCase,
} from './example'

/** Show spaces at the end of a line so a trailing space is something you can see. */
function visible(line: string) {
  return line.replace(/ +$/, (m) => '·'.repeat(m.length)).replace(/^ +/, (m) => '·'.repeat(m.length))
}

type Change = 'none' | 'stale' | 'rebuilt'

function Pane({ title, lines, other }: { title: string; lines: string[]; other: string[] }) {
  return (
    <div className="pg-pane">
      <p className="pg-pane__title">{title}</p>
      <div className="pg-pane__body" role="group" aria-label={title}>
        {lines.map((l, i) => {
          const differs = l !== other[i]
          return (
            <div key={i} className={cx('pg-pane__line', differs && 'is-diff')}>
              <span className="pg-code__n">{i + 1}</span>
              <span className="pg-pane__t">{visible(l) || ' '}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Expected output beside actual output, for three versions of the same change. */
export function TestDiff() {
  const [change, setChange] = useState<Change>('rebuilt')
  const actual = change === 'rebuilt' ? ACTUAL_FIRST_CHANGED : EXPECTED_FIRST
  const failed = change === 'rebuilt'
  const lines: TermLine[] = [
    { kind: 'cmd', text: 'make installcheck', prompt: '$' },
    ...(failed ? FAIL_OUT : PASS_OUT).split('\n').map((t) => ({ kind: (/^(not ok|# 1 of)/.test(t) ? 'err' : 'out') as TermLine['kind'], text: t })),
  ]
  const diffLines: TermLine[] = failed
    ? [{ kind: 'cmd', text: 'cat regression.diffs', prompt: '$' }, ...DIFF_OUT.split('\n').map((t) => ({ kind: (/^-(?!--\s)/.test(t) ? 'err' : /^\+(?!\+\+\s)/.test(t) ? 'add' : 'out') as TermLine['kind'], text: t }))]
    : []
  return (
    <div className="pg-tdiff">
      <Chips
        label="What changed in the C file"
        value={change}
        onChange={setChange}
        options={[
          { value: 'none', label: 'Nothing' },
          { value: 'stale', label: `Greeting edited, not rebuilt` },
          { value: 'rebuilt', label: 'Greeting edited, rebuilt and installed' },
        ]}
      />
      <p className="pg-tdiff__what">
        {change === 'none' ? (
          <>The C file still says <code>Hello from hello world extension!</code></>
        ) : (
          <>
            The C file now says <code>{CHANGED_GREETING}</code>
            {change === 'stale' ? '. Nobody ran make or make install, so the installed library is the old one.' : '. make and make install were run.'}
          </>
        )}
      </p>
      <div className="pg-tdiff__panes">
        <Pane title="tests/expected/hello_world.out" lines={EXPECTED_FIRST} other={actual} />
        <Pane title="results/hello_world.out" lines={actual} other={EXPECTED_FIRST} />
      </div>
      <p className="pg-tdiff__legend">First query only. A dot marks a space at the start or end of a line. Shaded lines differ.</p>
      <Term title="Terminal" kind="recorded" lines={failed ? [...lines, { kind: 'out', text: '' }, ...diffLines] : lines} />
    </div>
  )
}

const lineList = (t: string) => (t === '' ? [] : t.endsWith('\n') ? t.slice(0, -1).split('\n') : t.split('\n'))

/** Write the expected output of a new test, and have it checked character for character. */
export function AddTestCase() {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const mine = checked === null ? [] : lineList(checked)
  const real = EXTRA_EXPECTED
  const n = Math.max(mine.length, real.length)
  const first = (() => {
    for (let i = 0; i < n; i++) if (mine[i] !== real[i]) return i
    return -1
  })()
  const pass = checked !== null && first === -1
  return (
    <div className="pg-add">
      <div className="pg-add__sql">
        <p className="pg-add__cap">tests/sql/hello_world.sql, the new end of the file</p>
        <Code lines={EXTRA_SQL} numbers={false} />
      </div>
      <label className="pg-add__label" htmlFor="pg-add-exp">
        tests/expected/hello_world.out: write what psql prints after those two lines
      </label>
      <textarea
        id="pg-add-exp"
        className="pg-add__box"
        rows={7}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setChecked(null)
        }}
        placeholder={'one line per line, including the blank one at the end'}
      />
      <div className="pg-add__bar">
        <button type="button" className="sb-btn" onClick={() => setChecked(text)}>
          Check it like pg_regress
        </button>
        <button type="button" className="sb-btn sb-btn--quiet" onClick={() => setHint((h) => !h)}>
          {hint ? 'Hide the hint' : 'Hint'}
        </button>
        <button
          type="button"
          className="sb-btn sb-btn--quiet"
          onClick={() => {
            setText(EXTRA_EXPECTED.join('\n') + '\n')
            setChecked(null)
          }}
        >
          Fill in the real output
        </button>
      </div>
      {hint ? (
        <p className="pg-add__hint">
          psql draws a table: the column name, a row of dashes as wide as the column, the value, then <code>(1 row)</code> and a blank line. It puts one space on each side of the column’s widest entry, and the number is pushed to the right.
        </p>
      ) : null}
      {checked !== null ? (
        <div className={cx('pg-add__result', pass ? 'is-pass' : 'is-fail')} aria-live="polite">
          {pass ? (
            <p>Every character matches, so the test passes.</p>
          ) : (
            <>
              <p>
                {first < mine.length ? 'Line ' + (first + 1) + ' differs.' : 'The real output has ' + (real.length - mine.length) + ' more line' + (real.length - mine.length === 1 ? '' : 's') + '.'} pg_regress would report this as a failed test.
              </p>
              <div className="pg-add__diff">
                {Array.from({ length: n }, (_, i) =>
                  mine[i] === real[i] ? (
                    <div key={i} className="pg-add__dl">
                      <span aria-hidden="true"> </span>
                      <span>{visible(real[i] ?? '') || ' '}</span>
                    </div>
                  ) : (
                    <React.Fragment key={i}>
                      {mine[i] !== undefined ? (
                        <div className="pg-add__dl is-mine">
                          <span aria-hidden="true">−</span>
                          <span>{visible(mine[i]) || ' '}</span>
                          <i className="sb-visually-hidden"> (yours)</i>
                        </div>
                      ) : null}
                      {real[i] !== undefined ? (
                        <div className="pg-add__dl is-real">
                          <span aria-hidden="true">+</span>
                          <span>{visible(real[i]) || ' '}</span>
                          <i className="sb-visually-hidden"> (real)</i>
                        </div>
                      ) : null}
                    </React.Fragment>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

/** The edge case: the same function with and without STRICT, called with 41 and NULL. */
export function StrictSwitch() {
  const [c, setC] = useState<StrictCase>('strict')
  const [arg, setArg] = useState<'41' | 'null'>('null')
  const run = STRICT_RUNS[c][arg]
  const call = arg === '41' ? 'SELECT add_one(41);' : 'SELECT add_one(NULL);'
  const lines: TermLine[] = [{ kind: 'cmd', text: call, prompt: 'root=#' }]
  if (run.notice) lines.push({ kind: 'out', text: 'NOTICE:  add_one was called' })
  lines.push(
    { kind: 'out', text: ' add_one ' },
    { kind: 'out', text: '---------' },
    { kind: 'out', text: run.shown === '' ? '        ' : run.shown.padStart(8, ' ') },
    { kind: 'out', text: '(1 row)' },
  )
  const gate = c === 'strict' && arg === 'null'
  return (
    <div className="pg-strict">
      <div className="pg-strict__ctl">
        <Chips
          label="How the function is declared"
          value={c}
          onChange={setC}
          options={[
            { value: 'strict', label: 'STRICT' },
            { value: 'loose', label: 'Not STRICT, C ignores NULL' },
            { value: 'checked', label: 'Not STRICT, C checks' },
          ]}
        />
        <Chips
          label="The argument"
          value={arg}
          onChange={setArg}
          options={[
            { value: '41', label: '41' },
            { value: 'null', label: 'NULL' },
          ]}
        />
      </div>
      <div className="pg-strict__flow" aria-label="What happens to the call">
        <span className="pg-strict__node">add_one({arg === 'null' ? 'NULL' : '41'})</span>
        <span className="pg-strict__arrow" aria-hidden="true">→</span>
        <span className={cx('pg-strict__node', 'is-gate', gate && 'is-hit')}>
          Postgres: is any argument NULL, and is the function STRICT?
          <small>{gate ? 'Yes. Return NULL.' : 'No. Go on.'}</small>
        </span>
        <span className="pg-strict__arrow" aria-hidden="true">→</span>
        <span className={cx('pg-strict__node', run.notice ? 'is-ran' : 'is-skipped')}>
          Your C function
          <small>{run.notice ? 'runs' : 'never runs'}</small>
        </span>
      </div>
      <div className="pg-strict__code">
        <p className="pg-strict__cap">
          SQL file: <code>{STRICT_SQL[c]}</code>
        </p>
        <Code lines={STRICT_C[c]} numbers={false} lit={c === 'checked' ? [4, 5] : c === 'loose' ? [4] : []} />
      </div>
      <Term title="psql" kind="recorded" lines={lines} />
    </div>
  )
}
