#!/usr/bin/env node
/**
 * Make a comment-free copy of the Apps Script source, ready to paste into the
 * Apps Script editor.
 *
 *   node scripts/strip-comments.mjs                      # writes to stdout
 *   node scripts/strip-comments.mjs source.gs out.gs     # writes to a file
 *
 * The comments are blanked out rather than deleted, so every token keeps the
 * exact position it had: the output can only differ from the input in
 * whitespace, never in meaning. Lines that held nothing but a comment are
 * then dropped, which is what makes the pasted file shorter.
 *
 * The scanner understands line comments, block comments, single- and
 * double-quoted strings and regular-expression literals, so a slash inside a
 * pattern such as /^[a-f0-9]{64}$/i is never mistaken for the start of a
 * comment.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Blanks out every comment in the source.
 *
 * A comment becomes spaces, with its newlines kept, so the code around it
 * cannot move and no two tokens can be joined.
 */
export function stripComments(source) {
  const out = [];
  let i = 0;
  let previous = '';
  let word = '';
  const n = source.length;

  const isWordChar = c => /[A-Za-z0-9_$]/.test(c);
  // A slash after one of these opens a regular expression, not a division.
  const startsRegex = () => {
    if (previous === '') return true;
    if ('(,=:[!&|?{};+-*%^<>~'.includes(previous)) return true;
    return ['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'].includes(word);
  };

  while (i < n) {
    const c = source[i];

    // A quoted string: copied as it is, escapes included.
    if (c === "'" || c === '"') {
      const quote = c;
      out.push(c);
      i += 1;
      while (i < n) {
        out.push(source[i]);
        if (source[i] === '\\') {
          if (i + 1 < n) { out.push(source[i + 1]); i += 2; continue; }
          i += 1;
          continue;
        }
        if (source[i] === quote) { i += 1; break; }
        i += 1;
      }
      previous = quote;
      word = '';
      continue;
    }

    // A line comment: blanked out to the end of the line.
    if (c === '/' && source[i + 1] === '/') {
      while (i < n && source[i] !== '\n') { out.push(' '); i += 1; }
      continue;
    }

    // A block comment: blanked out, but its newlines are kept so that every
    // line after it stays on its own line.
    if (c === '/' && source[i + 1] === '*') {
      out.push(' ', ' ');
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        out.push(source[i] === '\n' ? '\n' : ' ');
        i += 1;
      }
      if (i < n) { out.push(' ', ' '); i += 2; }
      continue;
    }

    // A regular-expression literal: copied as it is.
    if (c === '/' && startsRegex()) {
      out.push(c);
      i += 1;
      let inClass = false;
      while (i < n) {
        const d = source[i];
        out.push(d);
        if (d === '\\') {
          if (i + 1 < n) { out.push(source[i + 1]); i += 2; continue; }
          i += 1;
          continue;
        }
        if (d === '[') inClass = true;
        else if (d === ']') inClass = false;
        else if (d === '/' && !inClass) { i += 1; break; }
        else if (d === '\n') break;
        i += 1;
      }
      // The flags after the pattern.
      while (i < n && /[a-z]/.test(source[i])) { out.push(source[i]); i += 1; }
      previous = '/';
      word = '';
      continue;
    }

    out.push(c);
    if (isWordChar(c)) {
      word += c;
    } else {
      word = '';
    }
    if (!/\s/.test(c)) previous = c;
    i += 1;
  }

  return out.join('');
}

/**
 * The stripped source, with the lines that held only a comment removed.
 */
export function stripCommentsToLines(source) {
  return stripComments(source)
    .split('\n')
    .filter(line => line.trim() !== '')
    .join('\n');
}

/* Run as a command only when this file is the entry point, so the functions
 * above can also be imported by the tests. */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sourcePath = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'google-apps-script', 'Code.gs');
  const outputPath = process.argv[3] ? resolve(process.argv[3]) : '';

  const source = await readFile(sourcePath, 'utf8');
  const stripped = stripCommentsToLines(source);

  if (!outputPath) {
    process.stdout.write(stripped.endsWith('\n') ? stripped : stripped + '\n');
  } else {
    await writeFile(outputPath, stripped.endsWith('\n') ? stripped : stripped + '\n', 'utf8');
    const lines = stripped.split('\n').length;
    process.stdout.write(`wrote ${outputPath} (${lines} lines, ${source.split('\n').length} before)\n`);
  }
}
