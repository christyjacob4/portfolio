'use client'

// Act 6: three real fixes and what each one costs.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { pairs, PARAGRAPH_CHARS, PARAGRAPH_PIECES, REVERSED, SPLITS } from './example'
import { PieceCard } from './Shared'

type Key = 'letters' | 'patches' | 'tool'

const fmt = (n: number) => n.toLocaleString('en-US')
const longer = (PARAGRAPH_CHARS / PARAGRAPH_PIECES).toFixed(1)
const work = (pairs(PARAGRAPH_CHARS) / pairs(PARAGRAPH_PIECES)).toFixed(0)

const FIXES: Record<Key, { name: string; gets: React.ReactNode; fixes: string; costs: React.ReactNode; source: string }> = {
  letters: {
    name: 'Letters or bytes as pieces',
    gets: 'One piece for every letter or byte. Counting s’s becomes counting pieces.',
    fixes: 'Nothing is hidden inside a piece any more.',
    costs: (
      <>
        The text gets longer. The 37-word paragraph from Act 2 goes from {PARAGRAPH_PIECES} pieces to{' '}
        {PARAGRAPH_CHARS}: {longer} times longer, and about {work} times more pairs for attention to compare ({fmt(pairs(PARAGRAPH_PIECES))} to{' '}
        {fmt(pairs(PARAGRAPH_CHARS))}).
      </>
    ),
    source:
      'ByT5 (Xue et al., 2022) trained byte-level models. Its abstract says byte sequences are longer than token sequences and finds the byte-level models competitive with token-level ones once parameters, training compute and inference speed are weighed.',
  },
  patches: {
    name: 'Bytes in patches',
    gets: 'Bytes, grouped into short fixed patches. One model works between patches, a small one inside each.',
    fixes: 'The bytes are still there for the small model to see, while the big model reads a much shorter sequence.',
    costs: 'A more complicated model, in exchange for shorter sequences.',
    source:
      'MegaByte (Yu et al., 2023) proposes this. Its abstract reports sub-quadratic self-attention and results competitive with subword models on long-context language modelling.',
  },
  tool: {
    name: 'Hand it to a program',
    gets: 'The same word pieces as before. The model writes a line of code, and a program does the counting.',
    fixes: 'The count no longer depends on what is inside the pieces: "mississippi".count("s") is 4 every time.',
    costs: 'The model needs a tool to call. Without one, it is back to the pieces.',
    source:
      'The experiment in Act 4 switched tools off on purpose, so that it tested the model by itself.',
  },
}

export function FixMenu() {
  const [key, setKey] = useState<Key>('letters')
  const f = FIXES[key]
  return (
    <div className="tk-fix">
      <div className="tk-chips" role="group" aria-label="A way to fix it">
        {(Object.keys(FIXES) as Key[]).map((k) => (
          <button
            key={k}
            type="button"
            className={cx('tk-chipbtn', k === key && 'is-on')}
            aria-pressed={k === key}
            onClick={() => setKey(k)}
          >
            {FIXES[k].name}
          </button>
        ))}
      </div>
      <dl className="tk-fix__list">
        <div>
          <dt>The model receives</dt>
          <dd>{f.gets}</dd>
        </div>
        <div className="is-good">
          <dt>What it fixes</dt>
          <dd>{f.fixes}</dd>
        </div>
        <div className="is-cost">
          <dt>What it costs</dt>
          <dd>{f.costs}</dd>
        </div>
        <div>
          <dt>Where it comes from</dt>
          <dd>{f.source}</dd>
        </div>
      </dl>
    </div>
  )
}

/** Reading versus writing: why reversing a word can work. */
export function ReadWrite() {
  return (
    <div className="tk-rw">
      <div className="tk-rw__col">
        <p className="tk-row__label">
          <strong>What it reads</strong>
          <span>mississippi, 2 pieces</span>
        </p>
        <ol className="tk-pieces tk-pieces--dense" aria-label="The two pieces it reads">
          {SPLITS.mississippi.map((p, i) => (
            <PieceCard key={i} piece={p} target="" small showCount={false} />
          ))}
        </ol>
        <p className="tk-rw__note">The letters of each piece are not in what it receives.</p>
      </div>
      <div className="tk-rw__col is-out">
        <p className="tk-row__label">
          <strong>What it writes</strong>
          <span>ippississim, 4 different pieces</span>
        </p>
        <ol className="tk-pieces tk-pieces--dense" aria-label="The four pieces it writes">
          {REVERSED.map((p, i) => (
            <PieceCard key={i} piece={p} target="" small showCount={false} />
          ))}
        </ol>
        <p className="tk-rw__note">
          None of these four was in the input. To choose each one, the model has to recall how the pieces it read are spelled.
        </p>
      </div>
    </div>
  )
}
