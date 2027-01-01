'use client'

// Act 5: the same word written different ways, and how each is cut.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { countIn, FORMATS, type Piece } from './example'
import { PieceCard, vis } from './Shared'

const OPTIONS: { key: string; label: string; text: string }[] = [
  { key: 'plain', label: 'Plain', text: 'mississippi' },
  { key: 'upper', label: 'Capitals', text: 'MISSISSIPPI' },
  { key: 'spaced', label: 'Spaces', text: 'm i s s i s s i p p i' },
  { key: 'comma', label: 'Commas', text: 'm,i,s,s,i,s,s,i,p,p,i' },
  { key: 'hyphen', label: 'Hyphens', text: 'm-i-s-s-i-s-s-i-p-p-i' },
  { key: 'lines', label: 'One per line', text: 'm\ni\ns\ns\ni\ns\ns\ni\np\np\ni' },
]

/** Summary of how the s's fall across the pieces. */
function summarise(pieces: Piece[]) {
  const per = pieces.map((p) => countIn(p[0].toLowerCase(), 's'))
  const holding = per.filter((n) => n > 0).length
  return { holding, most: Math.max(...per), total: per.reduce((a, b) => a + b, 0) }
}

export function FormatChips({ start = 'plain' }: { start?: string }) {
  const [key, setKey] = useState(start)
  const opt = OPTIONS.find((o) => o.key === key) ?? OPTIONS[0]
  const pieces = FORMATS[key]
  const sum = summarise(pieces)
  const oneEach = sum.most === 1

  return (
    <div className="tk-fmt">
      <div className="tk-chips" role="group" aria-label="Ways to write the word">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            type="button"
            className={cx('tk-chipbtn', o.key === key && 'is-on')}
            aria-pressed={o.key === key}
            onClick={() => setKey(o.key)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="tk-row">
        <p className="tk-row__label">
          <strong>What you type</strong>
        </p>
        <p className="tk-fmt__text">{vis(opt.text)}</p>
      </div>

      <div className="tk-row tk-row--model">
        <p className="tk-row__label">
          <strong>What the model receives</strong>
          <span>{pieces.length} pieces</span>
        </p>
        <ol className="tk-pieces tk-pieces--dense" aria-label={`${pieces.length} pieces`}>
          {pieces.map((p, i) => (
            <PieceCard key={i} piece={p} target="s" reveal small showCount={false} />
          ))}
        </ol>
      </div>

      <p className={cx('tk-fmt__verdict', oneEach && 'is-good')}>
        {oneEach ? (
          <>
            <strong>{sum.holding} pieces hold an s, one each.</strong> Counting the s&rsquo;s is counting pieces.
          </>
        ) : (
          <>
            <strong>{sum.holding} pieces hold an s, up to {sum.most} in one piece.</strong> A piece&rsquo;s number
            does not say how many s&rsquo;s it hides.
          </>
        )}
      </p>
    </div>
  )
}

/** Ask, spell it out, read it back. */
export function SpellOut() {
  const ask = FORMATS.spellprompt
  const spelled = FORMATS.hyphen
  const sum = summarise(spelled)
  return (
    <div className="tk-spell">
      <div className="tk-row">
        <p className="tk-row__label">
          <strong>1. You ask</strong>
          <span>“{SENTENCE_TEXT_ASK}”</span>
        </p>
        <ol className="tk-pieces tk-pieces--dense" aria-label="The question as pieces">
          {ask.map((p, i) => (
            <PieceCard key={i} piece={p} target="s" reveal small showCount={false} />
          ))}
        </ol>
      </div>
      <p className="tk-two__arrow" aria-hidden="true">
        the model writes the letters out
      </p>
      <div className="tk-row tk-row--model">
        <p className="tk-row__label">
          <strong>2. It reads back what it wrote</strong>
          <span>m-i-s-s-i-s-s-i-p-p-i</span>
        </p>
        <ol className="tk-pieces tk-pieces--dense" aria-label="The spelled out word as pieces">
          {spelled.map((p, i) => (
            <PieceCard key={i} piece={p} target="s" reveal small showCount={false} />
          ))}
        </ol>
        <p className="tk-fmt__verdict is-good">
          <strong>{sum.holding} pieces hold an s, one each.</strong> The same word, now in a form the model can count.
        </p>
      </div>
    </div>
  )
}

const SENTENCE_TEXT_ASK = "Spell mississippi letter by letter, then count the s's."
