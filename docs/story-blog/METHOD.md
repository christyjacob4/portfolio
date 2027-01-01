# Story posts: the teaching method

Every teaching post on christyjacob.dev is being rewritten as a story the reader works through, not a
reference they skim. The structure comes from the Socratic Tutor method
(`~/.claude/skills/socratic-tutor/SKILL.md`): teach by asking questions that make the reader predict,
explain and find the flaw, and explain directly only what they could not have worked out.

A tutor has a live conversation. An article does not, so each part of the method is mapped to something
an article can do. This file is that mapping. It is the contract for every post; the per-post plans in
`plans/` fill it in.

## From tutor to article

| Socratic Tutor | In the article |
|---|---|
| Break the topic into 4-10 concrete subskills | The post's **acts**. Each act teaches one skill, named as something the reader can do ("say why attention needs a scale factor"), not a topic ("scaling"). 4-8 per post. |
| Say you will start with a few questions | A one-line invitation after the opening: answer three questions and the post adapts, or skip. |
| Diagnostic, 3-5 questions, easy to hard, one at a time, no teaching until it is done | **Where are you starting?** Three or four questions, one visible at a time. Each sets the reader's starting level for one or two skills. No explanation is shown between them. |
| Show the skill map and propose where to start; let the user override | The **skill map**: every skill with its level. After the diagnostic it names the act to start from and offers a link there; skills the reader already holds have their act folded to a short recap that opens on click. The reader can ignore the advice. |
| One question at a time; stop after the question | Each act opens with a **prediction**: the reader commits to an answer before the figure shows it. Nothing that gives the answer away is on screen until they commit or ask to be told. |
| Questions that make them predict, explain why, find the flaw, apply, connect | The five question kinds, below. Each plan says which kind each question is. |
| Wrong answer: ask a narrower question; explain only after 2-3 misses, then re-test from another angle | A wrong choice gets a **narrower question** written for that specific wrong idea, not the answer. After the second miss the answer is shown, and the same idea comes back later in the post in a different form. |
| Right answer: sometimes play devil's advocate | **Are you sure?** A plausible wrong claim placed after a correct answer; the reader has to say what is wrong with it. |
| Short explanations only for new material | Prose between questions is short and carries only what the reader could not derive: definitions, conventions, history, measured numbers. |
| Practical exercises; check actual output | Exercises on the figure itself: drag the value until X happens, click the cell that breaks, predict what this code prints and then run it in the page. The figure checks the result. |
| Levels are earned: 2+ independent checks, one of them unprompted recall | A skill's level rises only from answered questions: one in its own act, one later with no warning. Reading alone never raises it past 2. |
| Spaced review without warning; failing lowers the level | **Callbacks**: one or two acts later an earlier idea is asked again inside a new problem, unannounced. A miss lowers that skill on the map and links back to its act. |
| Level 5 needs an edge case and a clear explanation | One **edge case** per post for the readers who want it, and a final question that asks the reader to pick the explanation they would give a colleague. |
| Mastery ends with a mixed final assessment and the weakest areas | **Check yourself**: one question per skill in mixed order and one problem that needs several skills at once. It ends with the final map and links to the reader's weakest acts. |
| Commands: show progress, harder, easier, just tell me, save state | The map is always one tap away. Every question has **Just tell me**. A depth switch hides or shows the maths and code. Progress is kept in the browser and can be reset. |
| Do not flatter | Feedback states what was right or wrong and why. No "Great job!". |

## Levels

The tutor's six levels, as an article can measure them:

| Level | Tutor | How a reader gets there |
|---|---|---|
| 0 | unaware | Start, unless the diagnostic says otherwise. |
| 1 | heard of it | Diagnostic: recognised the idea. |
| 2 | can follow along | Read the act (scrolled through it). |
| 3 | can do with help | Got the act's prediction right after a narrower question or a hint. |
| 4 | can do independently | Got a question on the skill right first time, and got its callback right later. |
| 5 | can teach it | Level 4, plus the edge case and the explain-it question. |

A missed callback drops the skill one level. The default target is 4 on every skill.

## The five question kinds

1. **Predict.** What will happen when...? Answered by clicking a choice, dragging to a guessed value, or
   clicking the place in the figure where it happens. The figure then plays the real outcome.
2. **Explain why.** The outcome is shown; choose or build the reason.
3. **Find the flaw.** A confident, plausible, wrong statement. Mark what is wrong.
4. **Apply.** Same idea, new case with different numbers or a different setting.
5. **Connect.** Two ideas from different acts (or from an earlier post in the series): how does one
   explain the other?

Questions must have one defensible answer, and each wrong choice must be a mistake a real reader makes.
A wrong choice nobody would pick is not allowed.

## Rules for the story

- **Open on a puzzle, not a summary.** A concrete situation with a question the reader cannot yet answer.
  The post is the answer. No "In this post we will".
- **One running example for the whole post.** The same sentence, the same vector, the same model, the same
  numbers appear in every figure, so the reader builds one picture instead of eight.
- **Concrete before abstract.** Numbers before symbols, a picture before a formula, a formula before code.
- **A figure for every idea, and one job per figure.** If an act has no figure, it is not finished.
- **Each act ends on the question that the next act answers.**
- **Keep what is true.** The existing posts are the source of facts: every claim, formula, number, paper
  and piece of code. Rewrite the telling freely; do not invent results, benchmarks or quotes. A number
  that cannot be traced to the old post or to its cited paper is left out. Flag anything in the old post
  that looks wrong instead of repeating it.
- **Code stays, later.** Code comes after the idea is earned, and the long listings fold away behind the
  depth switch. The reader who wants to copy an implementation can still find all of it.
- **Plain words.** Short sentences. Terms are defined when first used. No em dashes.

## Rules for the article as a thing people use

- **It reads end to end with no clicks.** A reader who never answers anything still gets a complete,
  well-illustrated article. Questions never block scrolling; "Just tell me" is always there.
- **Nothing leaves the browser.** No accounts, no network calls for progress. The site is a static export.
- **Works on a phone**, with the keyboard, with reduced motion, and with JavaScript still loading (the
  text is in the HTML).
- **The site stays the site.** Dark theme, nav, footer, Geist and Lora, the grain. Only the article
  pages change; the home page, projects, work, talks and the blog index are untouched.
- **Nothing overflows.** Checked at 360, 390, 768, 1280 and 1440 wide.

## Series

Seven posts form a course, in order: Deep learning from first principles, Optimizers, Regularization,
Language modeling, Attention, KV caching, Flash attention. Each later post's diagnostic includes one
callback to the post before it, and each plan names what it assumes from earlier posts. The other posts
stand alone and say what they assume.
