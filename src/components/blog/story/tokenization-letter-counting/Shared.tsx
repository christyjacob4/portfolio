'use client'

// Small pieces every figure in this post shares: a piece of text as the model
// receives it (a token number, and the text it stands for).

import React from 'react'
import { cx } from '@/components/story/util'
import { countIn, type Piece } from './example'

/** Make spaces and line breaks visible. */
export const vis = (t: string) => t.replace(/ /g, '␣').replace(/\n/g, '↵')

/** Text with every occurrence of a letter marked. */
export function Marked({ text, target }: { text: string; target: string }) {
  if (!target) return <>{vis(text)}</>
  const parts = text.split('')
  return (
    <>
      {parts.map((ch, i) => (
        <span key={i} className={cx(ch.toLowerCase() === target.toLowerCase() && 'tk-hit')}>
          {vis(ch)}
        </span>
      ))}
    </>
  )
}

/**
 * One piece as the model gets it: the number is the main thing. The text it
 * stands for is a small caption. With `reveal`, the count of the target
 * letter inside is shown, as a reader who can look inside would see it.
 */
export function PieceCard({
  piece,
  target,
  reveal = false,
  exact = true,
  showCount = true,
  small = false,
}: {
  piece: Piece
  target: string
  reveal?: boolean
  exact?: boolean
  showCount?: boolean
  small?: boolean
}) {
  const [text, id] = piece
  const n = target ? countIn(text.toLowerCase(), target.toLowerCase()) : 0
  return (
    <li className={cx('tk-piece', small && 'is-small', !exact && 'is-approx')}>
      <span className="tk-piece__id">{exact ? id : '?'}</span>
      <span className="tk-piece__text">
        <Marked text={text} target={reveal ? target : ''} />
      </span>
      {showCount ? (
        <span className={cx('tk-piece__count', reveal && n > 0 && 'is-on')}>
          {reveal ? (n > 0 ? `${target} × ${n}` : `no ${target}`) : `${target} inside: ?`}
        </span>
      ) : null}
    </li>
  )
}
