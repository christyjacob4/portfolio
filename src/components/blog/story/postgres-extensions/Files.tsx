'use client'

// Opening and Act 1: the call that does not work yet, and the four files with
// the places where they must agree.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { Chips, Code, recordedLines, segment, Term, marksFor } from './Shared'
import {
  CREATE_OK,
  FILE_PATH,
  SELECT_BEFORE,
  SELECT_OK,
  TIE_COLOR_VAR,
  TIE_IDS,
  TIE_LABEL,
  TIE_SAYS,
  type FileId,
  type TieId,
} from './example'

const CARDS: { id: FileId; only: number[]; who: string }[] = [
  { id: 'c', only: [7, 9], who: 'Compiled by make into a library' },
  { id: 'sql', only: [2, 4, 6], who: 'Run once, by CREATE EXTENSION' },
  { id: 'control', only: [3, 4], who: 'Read first, by CREATE EXTENSION' },
  { id: 'make', only: [1, 2, 3, 4], who: 'Read by make. Postgres never opens it' },
]

/** The opening: the same call before and after the extension exists. */
export function OpeningCall() {
  const [state, setState] = useState<'before' | 'after'>('before')
  const lines =
    state === 'before'
      ? recordedLines(SELECT_BEFORE.cmd, SELECT_BEFORE.out)
      : [...recordedLines(CREATE_OK.cmd, CREATE_OK.out), ...recordedLines(SELECT_OK.cmd, SELECT_OK.out)]
  return (
    <div className="pg-open">
      <Segmented
        label="When"
        value={state}
        onChange={setState}
        options={[
          { value: 'before', label: 'Today' },
          { value: 'after', label: 'In an hour' },
        ]}
      />
      <Term title="psql, connected to the running database" kind="recorded" lines={lines} />
    </div>
  )
}

/** The four files, with the places where one must agree with another. */
export function FourFiles() {
  const [tie, setTie] = useState<TieId>('fn')
  const ties = [tie]
  return (
    <div className="pg-four">
      <Chips
        label="What to follow across the files"
        value={tie}
        onChange={setTie}
        options={TIE_IDS.map((t) => ({ value: t, label: TIE_LABEL[t], color: TIE_COLOR_VAR[t] }))}
      />
      <div className="pg-four__grid">
        {CARDS.map((c) => (
          <div className="pg-card" key={c.id}>
            <p className="pg-card__head">
              <span className="pg-card__path">{segment(FILE_PATH[c.id], marksFor(c.id, 0, ties))}</span>
            </p>
            <Code file={c.id} only={c.only} ties={ties} numbers />
            <p className="pg-card__who">{c.who}</p>
          </div>
        ))}
      </div>
      <p className={cx('pg-four__says')} style={{ ['--m' as string]: TIE_COLOR_VAR[tie] }}>
        <i className="pg-four__dot" aria-hidden="true" />
        <span>{TIE_SAYS[tie]}</span>
      </p>
    </div>
  )
}
