'use client'

// Act 2: the same text cut three ways, and what each way costs.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import {
  pairs,
  PARAGRAPH_CHARS,
  PARAGRAPH_PIECES,
  PARAGRAPH_WORDS,
  SENTENCE_PIECES,
  SENTENCE_TEXT,
} from './example'
import { vis } from './Shared'

type Mode = 'letters' | 'pieces' | 'words'

const WORDS = SENTENCE_TEXT.replace('.', '').split(' ')
const TILES: Record<Mode, string[]> = {
  letters: [...SENTENCE_TEXT],
  pieces: SENTENCE_PIECES.map((p) => p[0]),
  words: WORDS,
}
const PARA: Record<Mode, number> = { letters: PARAGRAPH_CHARS, pieces: PARAGRAPH_PIECES, words: PARAGRAPH_WORDS }
const NAMES: Record<Mode, string> = { letters: 'Letters', pieces: 'Word pieces', words: 'Whole words' }
const DICT: Record<Mode, { big: string; small: string }> = {
  letters: {
    big: '256 entries',
    small: 'Byte values are enough to write any text, and the model never meets a word it does not know.',
  },
  pieces: {
    big: 'about 100,000 entries',
    small: 'The tokenizer used here holds 100,256 pieces. A new word is built from pieces it already knows.',
  },
  words: {
    big: 'no upper limit',
    small: 'Every form of every word needs its own entry, and a word that is not in it has nothing to stand for it.',
  },
}

const fmt = (n: number) => n.toLocaleString('en-US')

export function ThreeWays() {
  const [mode, setMode] = useState<Mode>('pieces')
  const tiles = TILES[mode]
  const n = tiles.length
  const maxPairs = pairs(PARA.letters)

  return (
    <div className="tk-three">
      <Segmented<Mode>
        label="How to cut the text"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'letters', label: 'Letters' },
          { value: 'pieces', label: 'Word pieces' },
          { value: 'words', label: 'Whole words' },
        ]}
      />

      <div className="tk-three__text">
        <p className="tk-row__label">
          <strong>The sentence as {NAMES[mode].toLowerCase()}</strong>
          <span>{n} to read</span>
        </p>
        <ul className={cx('tk-tiles', `is-${mode}`)} aria-label={`${n} ${NAMES[mode].toLowerCase()}`}>
          {tiles.map((t, i) => (
            <li key={i} className={cx('tk-tile', t === ' ' && 'is-space')}>
              {vis(t)}
            </li>
          ))}
        </ul>
      </div>

      <div className="tk-three__dict">
        <p className="tk-three__big">{DICT[mode].big}</p>
        <p className="tk-three__small">
          The dictionary. {DICT[mode].small}
        </p>
      </div>

      <div className="tk-three__work">
        <p className="tk-row__label">
          <strong>Work for attention on a {PARAGRAPH_WORDS}-word paragraph</strong>
          <span>every unit is compared with every unit</span>
        </p>
        {(['letters', 'pieces', 'words'] as Mode[]).map((m) => (
          <div key={m} className={cx('tk-bar', m === mode && 'is-on')}>
            <span className="tk-bar__name">{NAMES[m]}</span>
            <span className="tk-bar__track" aria-hidden="true">
              <span className="tk-bar__fill" style={{ width: `${Math.max(1.5, (pairs(PARA[m]) / maxPairs) * 100)}%` }} />
            </span>
            <span className="tk-bar__val">
              {fmt(PARA[m])} units, {fmt(pairs(PARA[m]))} pairs
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
