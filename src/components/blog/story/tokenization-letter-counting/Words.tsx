'use client'

// Act 1: the word as the reader sees it, and as the model receives it.

import React, { useState } from 'react'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { countIn, DEMO_WORDS, splitWord, SPLITS } from './example'
import { PieceCard } from './Shared'

/** Two rows for one word: what a reader sees, and what the model receives. */
export function TwoViews({ fixed = false }: { fixed?: boolean }) {
  const [choice, setChoice] = useState('mississippi')
  const [typed, setTyped] = useState('')
  const [target, setTarget] = useState('s')
  const [reveal, setReveal] = useState(false)

  const clean = typed.toLowerCase().replace(/[^a-z]/g, '').slice(0, 18)
  const word = fixed ? 'mississippi' : clean || choice
  const { pieces, exact } = splitWord(word)
  const letters = [...word]
  const total = countIn(word, target)
  const t = target.toLowerCase()

  return (
    <div className="tk-two">
      {!fixed ? (
        <div className="tk-two__controls">
          <div className="tk-chips" role="group" aria-label="Pick a word">
            {DEMO_WORDS.map((w) => (
              <button
                key={w}
                type="button"
                className={cx('tk-chipbtn', !clean && choice === w && 'is-on')}
                aria-pressed={!clean && choice === w}
                onClick={() => {
                  setTyped('')
                  setChoice(w)
                }}
              >
                {w}
              </button>
            ))}
          </div>
          <div className="tk-two__fields">
            <label className="tk-field">
              <span>Or type a word</span>
              <input
                type="text"
                value={typed}
                maxLength={18}
                placeholder="type here"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
            <label className="tk-field tk-field--one">
              <span>Letter to count</span>
              <input
                type="text"
                value={target}
                maxLength={1}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setTarget(e.target.value.toLowerCase().replace(/[^a-z]/g, '').slice(-1))}
              />
            </label>
          </div>
        </div>
      ) : null}

      <div className="tk-row">
        <p className="tk-row__label">
          <strong>What you see</strong>
          <span>
            {letters.length} letters{t ? `, ${total} of them ${t}` : ''}
          </span>
        </p>
        <div className="tk-letters" role="img" aria-label={`${word}, spelled out: ${letters.join(' ')}`}>
          {letters.map((ch, i) => (
            <span key={i} className={cx('tk-letter', t && ch === t && 'is-hit')}>
              {ch}
            </span>
          ))}
        </div>
      </div>

      <p className="tk-two__arrow" aria-hidden="true">
        the tokenizer cuts it into pieces
      </p>

      <div className="tk-row tk-row--model">
        <p className="tk-row__label">
          <strong>What the model receives</strong>
          <span>
            {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}, each one a number
          </span>
        </p>
        <ol className="tk-pieces" aria-label={`The ${pieces.length} pieces the model receives`}>
          {pieces.map((p, i) => (
            <PieceCard key={i} piece={p} target={t} reveal={reveal} exact={exact} showCount={!!t} />
          ))}
        </ol>
        {t ? (
          <button type="button" className="tk-reveal" aria-pressed={reveal} onClick={() => setReveal((r) => !r)}>
            {reveal ? 'Hide what is inside' : `Look inside the pieces (you can, the model cannot)`}
          </button>
        ) : null}
        {reveal && t ? (
          <p className="tk-two__sum">
            {pieces
              .map((p) => countIn(p[0].toLowerCase(), t))
              .join(' + ')}{' '}
            = <strong>{total}</strong> {t}&rsquo;s. You added that up from the letters. The model gets only the
            numbers.
          </p>
        ) : null}
        {!exact ? (
          <p className="tk-note">
            This word is not in the list this page carries, so the cut is a rough guess and the pieces have no
            numbers. The five buttons above, and the other words the list holds, show the real cut.
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** Cut positions (after which letter index) of a listed word's real split. */
function cutsOf(word: string): number[] {
  const out: number[] = []
  let n = 0
  const ps = SPLITS[word] ?? []
  ps.slice(0, -1).forEach((p) => {
    n += p[0].length
    out.push(n - 1)
  })
  return out
}

/**
 * Inside a <Pick>: the reader clicks the gaps where they think the tokenizer
 * cuts the word. Values are the index of the letter the cut comes after.
 */
export function DrawCuts({ word }: { word: string }) {
  const pick = usePick()
  const letters = [...word]
  const real = cutsOf(word)
  const resolved = !!pick?.resolved
  return (
    <div className="tk-cuts" style={{ '--n': letters.length } as React.CSSProperties}>
      <div className="tk-cuts__wrap">
      <div className="tk-cuts__grid" style={{ gridTemplateColumns: `repeat(${letters.length}, minmax(0, 1fr))` }}>
        {letters.map((ch, i) => {
          const v = String(i)
          const selected = pick?.selected.includes(v)
          const isReal = resolved && real.includes(i)
          const wrong = pick?.wrong.includes(v)
          return (
            <span
              key={i}
              className={cx('tk-cuts__letter', isReal && 'cut-real', wrong && 'cut-wrong')}
              aria-hidden="true"
            >
              {ch}
            </span>
          )
        })}
      </div>
      {pick && !resolved ? (
        <div className="tk-cuts__btns" style={{ gridTemplateColumns: `repeat(${letters.length - 1}, minmax(0, 1fr))` }}>
          {letters.slice(0, -1).map((ch, i) => {
            const v = String(i)
            const selected = pick.selected.includes(v)
            const wrong = pick.wrong.includes(v)
            return (
              <button
                key={i}
                type="button"
                className={cx('tk-cuts__btn', selected && 'is-on')}
                aria-pressed={selected}
                aria-label={`Cut between ${ch} and ${letters[i + 1]} (after letter ${i + 1})`}
                disabled={wrong}
                onClick={() => pick.pick(v)}
              />
            )
          })}
        </div>
      ) : null}
      </div>
      {resolved ? (
        <ol className="tk-pieces tk-pieces--cuts" aria-label="The real cut">
          {(SPLITS[word] ?? []).map((p, i) => (
            <PieceCard key={i} piece={p} target="" showCount={false} small />
          ))}
        </ol>
      ) : (
        <p className="tk-cuts__hint">Tap the gap between two letters to cut the word there. Tap it again to undo.</p>
      )}
    </div>
  )
}
