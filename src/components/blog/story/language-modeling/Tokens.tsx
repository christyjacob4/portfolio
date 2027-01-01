'use client'

// Opening figure and Act 1: cutting text into tokens.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { CORPUS, cut, learn, MAX_MERGES } from './bpe'

// ---------------------------------------------------------------------------
// Opening: the same three words in two orders.
// ---------------------------------------------------------------------------

export function DogBitesMan() {
  const [order, setOrder] = useState<'dog' | 'man'>('dog')
  const biter = order === 'dog' ? 'dog' : 'man'
  const bitten = order === 'dog' ? 'man' : 'dog'
  const words = [biter, 'bites', bitten]
  return (
    <div className="lm-dbm">
      <Segmented
        label="Word order"
        value={order}
        onChange={setOrder}
        options={[
          { value: 'dog', label: 'Dog bites man' },
          { value: 'man', label: 'Man bites dog' },
        ]}
      />
      <p className="lm-dbm__sentence" aria-live="polite">
        {words.map((w, i) => (
          <span key={i} className={cx('lm-dbm__word', i === 1 && 'is-verb')}>
            {w}
          </span>
        ))}
      </p>
      <div className="lm-dbm__scene" role="img" aria-label={`The ${biter} does the biting. The ${bitten} is bitten.`}>
        <span className="lm-dbm__who is-biter">
          <small>does the biting</small>
          {biter}
        </span>
        <span className="lm-dbm__arrow" aria-hidden="true">
          <i />
          bites
        </span>
        <span className="lm-dbm__who">
          <small>gets bitten</small>
          {bitten}
        </span>
      </div>
      <div className="lm-dbm__pile">
        <p className="lm-label">What a network that ignores order receives</p>
        <div className="lm-dbm__chips">
          {['bites', 'dog', 'man'].map((w) => (
            <span key={w} className="lm-chip">
              {w}
            </span>
          ))}
        </div>
        <p className="lm-note">The same three words, in both cases.</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: three ways to cut a word
// ---------------------------------------------------------------------------

const WORD_VOCAB = ['the', 'a', 'dog', 'cat', 'sat', 'ran', 'on', 'mat', 'friend', 'friendly', 'friends', 'happy', 'happier']
const PIECE_VOCAB = ['un', 'friend', 'li', 'est', 'ly', 'er', 'the', 'dog', 'cat', 'happ', 'ier', 'y', 's', 'ed', 'ing', 'sat', 'ran', 'on', 'mat']

/** Cut greedily into the longest entries of the vocabulary; single letters are always there. */
function cutPieces(word: string): string[] {
  const out: string[] = []
  let i = 0
  while (i < word.length) {
    let j = word.length
    while (j > i + 1 && !PIECE_VOCAB.includes(word.slice(i, j))) j--
    out.push(word.slice(i, j))
    i = j
  }
  return out
}

type Rule = 'letters' | 'words' | 'pieces'

const RULES: { id: Rule; name: string; blurb: string }[] = [
  { id: 'letters', name: 'Letters', blurb: 'Every letter is one token.' },
  { id: 'words', name: 'Whole words', blurb: 'Every word is one token.' },
  { id: 'pieces', name: 'Pieces', blurb: 'The longest pieces the vocabulary has.' },
]

function tokensFor(rule: Rule, text: string): { t: string; known: boolean }[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  if (rule === 'letters') return words.flatMap((w) => [...w].map((t) => ({ t, known: true })))
  if (rule === 'words') return words.map((t) => ({ t, known: WORD_VOCAB.includes(t) }))
  return words.flatMap((w) => cutPieces(w).map((t) => ({ t, known: t.length === 1 || PIECE_VOCAB.includes(t) })))
}

export function CutTheWord() {
  const [text, setText] = useState('unfriendliest')
  const rows = useMemo(() => RULES.map((r) => ({ ...r, tokens: tokensFor(r.id, text) })), [text])
  return (
    <div className="lm-cut">
      <label className="lm-cut__field">
        <span className="lm-label">Your word</span>
        <input
          className="lm-input"
          value={text}
          maxLength={28}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          onChange={(e) => setText(e.target.value.replace(/[^a-zA-Z ]/g, ''))}
        />
      </label>
      {rows.map((r) => {
        const unknown = r.tokens.filter((t) => !t.known).length
        return (
          <div key={r.id} className="lm-cut__row">
            <div className="lm-cut__head">
              <span className="lm-cut__name">{r.name}</span>
              <span className="lm-cut__count">
                {r.tokens.length} {r.tokens.length === 1 ? 'token' : 'tokens'}
              </span>
            </div>
            <div className="lm-cut__chips" role="img" aria-label={`${r.name}: ${r.tokens.map((t) => t.t).join(', ')}`}>
              {r.tokens.length === 0 ? <span className="lm-note">Nothing to cut.</span> : null}
              {r.tokens.map((t, i) => (
                <span key={i} className={cx('lm-chip', !t.known && 'is-unknown')}>
                  {t.t}
                  {!t.known ? <b> not in the vocabulary</b> : null}
                </span>
              ))}
            </div>
            <p className={cx('lm-cut__verdict', unknown > 0 ? 'is-bad' : 'is-ok')}>
              {unknown > 0
                ? `The model cannot read this: ${unknown === 1 ? 'one entry is' : `${unknown} entries are`} missing from its vocabulary.`
                : r.id === 'letters'
                  ? 'Always readable, but every word becomes a long run of tokens.'
                  : r.id === 'words'
                    ? 'Readable, because this word is one of the entries.'
                    : 'Readable, and shorter than letters.'}
            </p>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: where pieces come from (byte pair encoding, run live)
// ---------------------------------------------------------------------------

export function BpeLab() {
  const [n, setN] = useState(0)
  const [test, setTest] = useState('lowest')
  const guessed = useResolved('a1-merge')
  const { merges, split } = useMemo(() => learn(CORPUS, n), [n])
  const all = useMemo(() => learn(CORPUS, MAX_MERGES).merges, [])
  const next = all[n]
  const pieces = useMemo(() => cut(test.toLowerCase(), merges), [test, merges])
  const last = n - 1
  return (
    <div className="lm-bpe">
      <Slider label="Merges done" value={n} min={0} max={MAX_MERGES} onChange={setN} format={(v) => `${v} of ${MAX_MERGES}`} />
      <div className="lm-bpe__grid">
        <div>
          <p className="lm-label">The corpus (word, how often, its pieces)</p>
          <ul className="lm-bpe__words">
            {Object.entries(CORPUS).map(([w, c]) => (
              <li key={w}>
                <span className="lm-bpe__w">{w}</span>
                <span className="lm-bpe__c">×{c}</span>
                <span className="lm-bpe__chips">
                  {split[w].map((s, i) => (
                    <span key={i} className={cx('lm-chip', s.length > 1 && 'is-merged', last >= 0 && s === merges[last].a + merges[last].b && 'is-new')}>
                      {s}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="lm-label">Merges so far</p>
          {merges.length === 0 ? <p className="lm-note">None yet. Every word is letters.</p> : null}
          <ol className="lm-bpe__merges">
            {merges.map((m, i) => (
              <li key={i} className={cx(i === last && 'is-new')}>
                <span>
                  {m.a} + {m.b}
                </span>
                <span className="lm-bpe__arrow" aria-hidden="true">
                  →
                </span>
                <b>{m.a + m.b}</b>
                <i>joined {m.count} times</i>
              </li>
            ))}
          </ol>
          {next && (n > 0 || guessed) ? (
            <p className="lm-note">
              Next: <b>{next.a}</b> followed by <b>{next.b}</b> appears {next.count} times, more than any other pair.
            </p>
          ) : next ? (
            <p className="lm-note">Make your guess above, or drag the slider to find out.</p>
          ) : (
            <p className="lm-note">Ten merges done. The vocabulary is the letters plus every piece above.</p>
          )}
        </div>
      </div>
      <div className="lm-bpe__test">
        <label className="lm-cut__field">
          <span className="lm-label">Try a word the corpus never contained</span>
          <input
            className="lm-input"
            value={test}
            maxLength={14}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            onChange={(e) => setTest(e.target.value.replace(/[^a-zA-Z]/g, ''))}
          />
        </label>
        <div className="lm-cut__chips" role="img" aria-label={`Cut into: ${pieces.join(', ')}`}>
          {pieces.map((p, i) => (
            <span key={i} className={cx('lm-chip', p.length > 1 && 'is-merged')}>
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
