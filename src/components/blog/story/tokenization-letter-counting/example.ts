// The running example for the story version of "Why LLMs Can't Count the Letters".
// Every figure and every number in the prose reads from here.
//
// The splits and token numbers below are real: they are the output of the
// cl100k_base byte-pair encoding (the one GPT-4 uses), produced by running the
// published tiktoken algorithm (regex split, then merge the lowest-ranked pair)
// over OpenAI's published cl100k_base vocabulary file. The post's own
// tiktoken listing prints the same splits for the five words it shows.
// A word typed into a figure that is not listed here is only approximated
// (see approximate()).

export type Piece = [text: string, id: number]

export const WORD = 'mississippi'
export const SECOND = 'strawberry'
export const TARGET = 's'

/** Real cl100k_base splits for the words the figures offer. */
export const SPLITS: Record<string, Piece[]> = {
  "mississippi": [["miss", 1869], ["issippi", 27126]],
  "strawberry": [["str", 496], ["aw", 675], ["berry", 15717]],
  "hippopotamus": [["hip", 2200], ["pop", 8539], ["ot", 354], ["amus", 56455]],
  "banana": [["banana", 88847]],
  "attention": [["attention", 54203]],
  "unbelievable": [["un", 359], ["belie", 32898], ["vable", 24694]],
  "bookkeeper": [["book", 2239], ["keeper", 19393]],
  "raspberry": [["ras", 13075], ["p", 79], ["berry", 15717]],
  "blueberry": [["blue", 12481], ["berry", 15717]],
  "committee": [["committee", 57885]],
  "parallel": [["parallel", 47203]],
  "tokenization": [["token", 5963], ["ization", 2065]],
  "accommodate": [["accom", 73087], ["mod", 2658], ["ate", 349]],
  "necessary": [["necessary", 95317]],
  "onomatopoeia": [["onom", 14609], ["at", 266], ["op", 454], ["oe", 4748], ["ia", 689]],
  "cat": [["cat", 4719]],
  "letter": [["letter", 9638]],
  "counting": [["count", 1868], ["ing", 287]],
  "language": [["language", 11789]],
  "model": [["model", 2590]],
  "programming": [["programming", 92726]],
  "pneumonia": [["p", 79], ["ne", 818], ["um", 372], ["onia", 21947]],
  "coffee": [["coffee", 79217]],
  "balloon": [["bal", 13616], ["loon", 32435]],
  "success": [["success", 5748]],
  "occurrence": [["occ", 14310], ["urrence", 21201]],
  "bubble": [["bubble", 78589]],
  "address": [["address", 5102]],
  "embarrass": [["emb", 9034], ["arrass", 21590]],
  "cinnamon": [["c", 66], ["innamon", 40435]],
  "lollipop": [["l", 75], ["ollipop", 90644]],
  "assessment": [["assessment", 65772]],
  "possession": [["pos", 981], ["session", 6045]],
  "misspell": [["miss", 1869], ["pell", 38622]],
  "transformer": [["transform", 4806], ["er", 261]],
  "elephant": [["ele", 10274], ["phant", 28022]],
  "butterfly": [["b", 65], ["utter", 6339], ["fly", 22374]],
  "sandwich": [["sand", 92346], ["wich", 17316]],
  "pepper": [["pe", 375], ["pper", 7067]],
  "tomato": [["tom", 38501], ["ato", 4428]],
  "potato": [["pot", 19644], ["ato", 4428]],
}

/** The same word, written different ways, cut by the real tokenizer (mississippi). */
export const FORMATS: Record<string, Piece[]> = {
  plain: [["miss", 1869], ["issippi", 27126]],
  spaced: [["m", 76], [" i", 602], [" s", 274], [" s", 274], [" i", 602], [" s", 274], [" s", 274], [" i", 602], [" p", 281], [" p", 281], [" i", 602]],
  comma: [["m", 76], [",i", 11538], [",s", 10900], [",s", 10900], [",i", 11538], [",s", 10900], [",s", 10900], [",i", 11538], [",p", 7385], [",p", 7385], [",i", 11538]],
  lines: [["m", 76], ["\n", 198], ["i", 72], ["\n", 198], ["s", 82], ["\n", 198], ["s", 82], ["\n", 198], ["i", 72], ["\n", 198], ["s", 82], ["\n", 198], ["s", 82], ["\n", 198], ["i", 72], ["\n", 198], ["p", 79], ["\n", 198], ["p", 79], ["\n", 198], ["i", 72]],
  upper: [["MISS", 80570], ["ISS", 31949], ["IP", 3378], ["PI", 1932]],
  hyphen: [["m",76],["-i",18064],["-s",1355],["-s",1355],["-i",18064],["-s",1355],["-s",1355],["-i",18064],["-p",2320],["-p",2320],["-i",18064]],
  spellprompt: [["Spell", 30128], [" miss", 3194], ["issippi", 27126], [" letter", 6661], [" by", 555], [" letter", 6661], [",", 11], [" then", 1243], [" count", 1797], [" the", 279], [" s", 274], ["'s", 596], [".", 13]],
  quoted: [["\"", 1], ["m", 76], ["\",", 498], [" \"", 330], ["i", 72], ["\",", 498], [" \"", 330], ["s", 82], ["\",", 498], [" \"", 330], ["s", 82], ["\",", 498], [" \"", 330], ["i", 72], ["\",", 498], [" \"", 330], ["s", 82], ["\",", 498], [" \"", 330], ["s", 82], ["\",", 498], [" \"", 330], ["i", 72], ["\",", 498], [" \"", 330], ["p", 79], ["\",", 498], [" \"", 330], ["p", 79], ["\",", 498], [" \"", 330], ["i", 72], ["\"", 1]],
  sentence: [["How", 4438], [" many", 1690], [" s", 274], ["'s", 596], [" are", 527], [" in", 304], [" miss", 3194], ["issippi", 27126], ["?", 30]],
}

export const SENTENCE_TEXT = 'The model never sees the letters.'
export const SENTENCE_PIECES: Piece[] = [["The", 791], [" model", 1646], [" never", 2646], [" sees", 16008], [" the", 279], [" letters", 12197], [".", 13]]

export const PARAGRAPH = "Ask any language model how many s's are in the word mississippi. There are four. A person takes about three seconds to count them. A model that can write a working program may still get it wrong."
export const PARAGRAPH_CHARS = 195
export const PARAGRAPH_WORDS = 37
export const PARAGRAPH_PIECES = 43

/** "strawberry" with spaces between the letters, cut by the real tokenizer. */
export const STRAW_SPACED: Piece[] = [["s", 82], [" t", 259], [" r", 436], [" a", 264], [" w", 289], [" b", 293], [" e", 384], [" r", 436], [" r", 436], [" y", 379]]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const countIn = (text: string, ch: string) => text.split(ch).length - 1

export const DEMO_WORDS = ['mississippi', 'strawberry', 'hippopotamus', 'banana', 'attention']

const KNOWN_PIECES = Array.from(
  new Set(
    Object.values(SPLITS)
      .flat()
      .map(([t]) => t)
      .filter((t) => t.length > 1),
  ),
).sort((a, b) => b.length - a.length)

/**
 * The split for a word. Listed words carry the real cl100k_base split
 * (`exact: true`). Any other word is approximated: the longest listed pieces
 * that fit, then single letters. The approximation has no token numbers.
 */
export function splitWord(word: string): { pieces: Piece[]; exact: boolean } {
  const w = word.toLowerCase()
  if (SPLITS[w]) return { pieces: SPLITS[w], exact: true }
  const out: Piece[] = []
  let i = 0
  while (i < w.length) {
    const hit = KNOWN_PIECES.find((p) => w.startsWith(p, i))
    const t = hit ?? w[i]
    out.push([t, 0])
    i += t.length
  }
  return { pieces: out, exact: false }
}

// ---------------------------------------------------------------------------
// The experiment: Zhang, Cao and You, "Counting Ability of Large Language
// Models and Impact of Tokenization" (arXiv:2410.19730), Table 1.
// GPT-4o mini, counting the letter a in random strings of the letters a and b.
// Average accuracy (%) over 1,000 strings per cell.
// ---------------------------------------------------------------------------

export type Format = 'pure' | 'space' | 'comma' | 'quote'
export type Length = '10-20' | '20-30' | '30-40'

export const FORMAT_INFO: Record<Format, { name: string; example: string }> = {
  pure: { name: 'Plain letters', example: 'abbaab' },
  space: { name: 'Space between letters', example: 'a b b a a b' },
  comma: { name: 'Comma and space', example: 'a, b, b, a, a, b' },
  quote: { name: 'Each letter in quotes', example: '"a", "b", "b", "a", "a", "b"' },
}
export const FORMATS_ORDER: Format[] = ['pure', 'space', 'comma', 'quote']

/** [format][length] -> { noCoT, cot } */
export const ACCURACY: Record<Format, Record<Length, { noCoT: number; cot: number }>> = {
  pure: {
    '10-20': { noCoT: 30.1, cot: 45.7 },
    '20-30': { noCoT: 15.1, cot: 9.1 },
    '30-40': { noCoT: 6.4, cot: 2.0 },
  },
  space: {
    '10-20': { noCoT: 46.2, cot: 58.4 },
    '20-30': { noCoT: 16.1, cot: 24.9 },
    '30-40': { noCoT: 7.5, cot: 10.9 },
  },
  comma: {
    '10-20': { noCoT: 56.0, cot: 55.4 },
    '20-30': { noCoT: 19.4, cot: 38.6 },
    '30-40': { noCoT: 10.2, cot: 28.1 },
  },
  quote: {
    '10-20': { noCoT: 50.7, cot: 96.8 },
    '20-30': { noCoT: 15.8, cot: 81.6 },
    '30-40': { noCoT: 7.9, cot: 56.1 },
  },
}

/** Table 4: strings of 80 to 100 letters, with step-by-step counting, format (d). Letter frequency is English text. */
export const RARE: { letter: string; accuracy: number; frequency: number }[] = [
  { letter: 'z', accuracy: 61.6, frequency: 0.07 },
  { letter: 'b', accuracy: 60.2, frequency: 1.48 },
  { letter: 'r', accuracy: 54.1, frequency: 6.02 },
  { letter: 'e', accuracy: 51.9, frequency: 12.7 },
]

// ---------------------------------------------------------------------------
// Act 2 arithmetic
// ---------------------------------------------------------------------------

/** Attention compares every piece with every piece, so the work grows as n x n. */
export const pairs = (n: number) => n * n

/** "ippississim" (mississippi backwards) cut by the real cl100k_base tokenizer. */
export const REVERSED: Piece[] = [['ipp', 2877], ['iss', 1056], ['iss', 1056], ['im', 318]]
