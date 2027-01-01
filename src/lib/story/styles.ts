// Story-post styles, inlined into the <head> of story pages only.
//
// They are plain CSS (no Tailwind directives), read at build time and rendered
// as a hoisted <style> tag by the post page, so they arrive with the HTML: the
// page is styled before any JavaScript runs, and no other page downloads them.

import fs from 'fs'
import path from 'path'

const cache = new Map<string, string>()

function minify(css: string) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}

/** The shared story stylesheet plus the given per-post figure stylesheets (paths from the repo root). */
export function storyCss(files: string[]): string {
  const key = files.join('|')
  // In development the files are re-read every time, so an edit to a figure's CSS shows on reload.
  const hit = process.env.NODE_ENV === 'production' ? cache.get(key) : undefined
  if (hit) return hit
  const css = ['src/styles/story.css', ...files]
    .map((f) => fs.readFileSync(path.join(process.cwd(), f), 'utf8'))
    .map(minify)
    .join('\n')
  cache.set(key, css)
  return css
}
