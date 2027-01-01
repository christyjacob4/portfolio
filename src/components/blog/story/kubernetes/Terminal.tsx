'use client'

// Act 5: a terminal that only pretends. Pick what you want to do, pick the
// command, and see what kubectl prints for that pod. Output follows the shape of
// real kubectl output.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, Term, termLines, type TermLine } from './Shared'
import { GOALS, OTHER_COMMANDS, sceneOutput, type Scene } from './example'

const WHAT: Record<string, string> = Object.fromEntries([
  ...GOALS.map((g) => [g.cmd, g.why]),
  ['kubectl cluster-info', 'cluster-info shows where the control plane answers. It says nothing about your pods.'],
])

export function KubectlTerminal() {
  const [scene, setScene] = useState<Scene>('broken')
  const [goal, setGoal] = useState(GOALS[1].id)
  const [lines, setLines] = useState<TermLine[]>([])
  const [done, setDone] = useState<string[]>([])
  const g = GOALS.find((x) => x.id === goal)!
  const all = [...GOALS.map((x) => x.cmd), ...OTHER_COMMANDS]
  const out = sceneOutput(scene)

  const run = (cmd: string) => {
    const o = out[cmd]
    const fits = cmd === g.cmd
    const more: TermLine[] = [
      ...termLines(cmd, o.out, o.kind === 'err'),
      {
        kind: 'note',
        text: fits ? `Right for this goal. ${WHAT[cmd]}` : `That ran, but it does not do this. ${WHAT[cmd]}`,
      },
    ]
    setLines((l) => [...l, ...more].slice(-60))
    if (fits && !done.includes(`${scene}-${g.id}`)) setDone((d) => [...d, `${scene}-${g.id}`])
  }

  return (
    <div className="k8-kt">
      <div>
        <p className="k8-cap">The pod</p>
        <Chips
          label="State of the pod"
          value={scene}
          onChange={(s) => {
            setScene(s)
            setLines([])
          }}
          options={[
            { value: 'running', label: 'Runs fine' },
            { value: 'broken', label: 'Image tag has a typo' },
          ]}
        />
      </div>
      <div>
        <p className="k8-cap">1. What do you want to do?</p>
        <Chips
          label="Goal"
          value={goal}
          onChange={setGoal}
          options={GOALS.map((x) => ({
            value: x.id,
            label: done.includes(`${scene}-${x.id}`) ? `${x.label} ✓` : x.label,
          }))}
        />
      </div>
      <div>
        <p className="k8-cap">2. Which command?</p>
        <div className="k8-kt__cmds">
          {all.map((cmd) => (
            <button key={cmd} type="button" className={cx('k8-kt__cmd')} onClick={() => run(cmd)}>
              {cmd}
            </button>
          ))}
        </div>
      </div>
      <Term
        title="Terminal"
        lines={
          lines.length
            ? lines
            : [
                {
                  kind: 'note',
                  text: 'Pick a goal, then a command, and the terminal runs it. Wide output scrolls sideways inside the box.',
                },
              ]
        }
        className="k8-kt__term"
      />
    </div>
  )
}
