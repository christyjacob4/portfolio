'use client'

// Act 8: the full machine, every part labelled with the act that built it,
// and a three-way switch that takes it apart.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'

type Design = 'both' | 'encoder' | 'decoder'

const ABOUT: Record<Design, { name: string; does: string }> = {
  both: {
    name: 'Encoder and decoder · the 2017 paper, for translation',
    does: 'Reads a whole sentence, then writes another one word at a time, looking back at what it read.',
  },
  encoder: {
    name: 'Encoder only · BERT, 2018',
    does: 'Reads everything at once, every word seeing every other. Gives back one vector per word: good for labels and search, not for writing.',
  },
  decoder: {
    name: 'Decoder only · GPT, 2018',
    does: 'Writes one word at a time, each word seeing only the words before it. The design behind modern large language models.',
  },
}

function Part({
  title,
  act,
  note,
  tone,
  gone,
}: {
  title: string
  act: string
  note?: string
  tone?: 'mask' | 'cross'
  gone?: boolean
}) {
  return (
    <div className={cx('tf-des__part', tone && `tf-des__part--${tone}`, gone && 'is-gone')} aria-hidden={gone}>
      <span className="tf-des__ptitle">{title}</span>
      {note ? <span className="tf-des__pnote">{note}</span> : null}
      <span className="tf-des__act">{act}</span>
    </div>
  )
}

export function DesignSwitch({ initial = 'both' }: { initial?: Design }) {
  const [d, setD] = useState<Design>(initial)
  const encOn = d !== 'decoder'
  const decOn = d !== 'encoder'
  const cross = d === 'both'
  return (
    <div className="tf-des" data-design={d}>
      <Segmented
        label="Which halves to keep"
        value={d}
        onChange={setD}
        options={[
          { value: 'both', label: 'Both halves' },
          { value: 'encoder', label: 'Encoder only' },
          { value: 'decoder', label: 'Decoder only' },
        ]}
      />
      <div className="tf-des__machine">
        <section className={cx('tf-des__half', !encOn && 'is-off')} aria-label="Encoder" aria-hidden={!encOn}>
          <p className="tf-des__htitle">Encoder</p>
          <Part title="Words + positions" act="Act 5" />
          <Part title="Self-attention" note="every word sees every word" act="Acts 2–4" />
          <Part title="Feed-forward, add & normalise" act="Act 6" />
          <p className="tf-des__times">× 6 blocks</p>
          <p className="tf-des__out">a vector for every word</p>
        </section>
        <div className={cx('tf-des__bridge', cross && 'is-on')} aria-hidden="true">
          <span>keys and values</span>
        </div>
        <section className={cx('tf-des__half', !decOn && 'is-off')} aria-label="Decoder" aria-hidden={!decOn}>
          <p className="tf-des__htitle">Decoder</p>
          <Part title="Words so far + positions" act="Act 5" />
          <Part title="Masked self-attention" note="sees only earlier words" act="Act 7" tone="mask" />
          <Part title="Cross-attention" note="queries here, keys and values from the encoder" act="Act 7" tone="cross" gone={!cross} />
          <Part title="Feed-forward, add & normalise" act="Act 6" />
          <p className="tf-des__times">× 6 blocks</p>
          <p className="tf-des__out">the next word</p>
        </section>
      </div>
      <div className="tf-des__about" aria-live="polite">
        <p className="tf-des__name">{ABOUT[d].name}</p>
        <p>{ABOUT[d].does}</p>
      </div>
    </div>
  )
}
