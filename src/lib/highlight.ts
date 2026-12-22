/**
 * Build-time syntax highlighting for CodeBlock and TokenPipeline. No dependencies:
 * a few regex passes per line, enough for the TypeScript, JSON, CSS and MDX shown on this site.
 * Output is escaped HTML, one string per line, with <span class="tok-*"> wrappers.
 */
export type CodeLang = 'ts' | 'json' | 'css' | 'mdx' | 'text';

export const langLabel: Record<CodeLang, string> = {
  ts: 'TypeScript',
  json: 'JSON',
  css: 'CSS',
  mdx: 'MDX',
  text: 'Text',
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (cls: string) => (m: string) => `<span class="tok-${cls}">${m}</span>`;

/** Replaces matches only in the parts of the line not already wrapped in a span. */
function pass(line: string, re: RegExp, fn: (m: string, ...g: string[]) => string): string {
  return line
    .split(/(<span class="tok-[a-z]+">.*?<\/span>)/)
    .map((part) => (part.startsWith('<span class="tok-') ? part : part.replace(re, fn as never)))
    .join('');
}

function ts(line: string): string {
  if (/^\s*(\/\/|\/\*|\*)/.test(line)) return wrap('comment')(line);
  let l = pass(line, /(\/\/ .*)$/, wrap('comment'));
  l = pass(l, /('[^']*'|`[^`]*`)/g, wrap('string'));
  l = pass(l, /\b(export|interface|type|const|let|import|from|return|string|number|boolean|true|false|null|undefined)\b/g, wrap('keyword'));
  l = pass(l, /\b([A-Z]\w+)\b/g, wrap('property'));
  l = pass(l, /\b(\d+(\.\d+)?)\b/g, wrap('number'));
  return l;
}

function json(line: string): string {
  let l = pass(line, /"([^"]*)"(?=\s*:)/g, wrap('property'));
  l = pass(l, /"[^"]*"/g, wrap('string'));
  l = pass(l, /\b(true|false|null)\b/g, wrap('keyword'));
  l = pass(l, /-?\b\d+(\.\d+)?\b/g, wrap('number'));
  return l;
}

function css(line: string): string {
  if (/^\s*(\/\*|\*)/.test(line)) return wrap('comment')(line);
  let l = pass(line, /(--[\w-]+)(?=\s*:)/g, wrap('property'));
  l = pass(l, /\b(var|calc|rgba?)(?=\()/g, wrap('keyword'));
  l = pass(l, /(--[\w-]+)/g, wrap('string'));
  l = pass(l, /(#[0-9a-fA-F]{3,8}|\b\d+(\.\d+)?(px|rem|em|%|ms)?\b)/g, wrap('number'));
  return l;
}

function mdx(line: string): string {
  if (/^---\s*$/.test(line)) return wrap('comment')(line);
  if (/^#{1,6} /.test(line)) return wrap('keyword')(line);
  let l = pass(line, /^(\s*[\w-]+)(?=:)/, wrap('property'));
  l = pass(l, /("[^"]*")/g, wrap('string'));
  l = pass(l, /(&lt;\/?[A-Z]\w*|\/?&gt;)/g, wrap('keyword'));
  l = pass(l, /\b(import|from)\b/g, wrap('keyword'));
  return l;
}

const passes: Record<CodeLang, (l: string) => string> = { ts, json, css, mdx, text: (l) => l };

export function highlight(code: string, lang: CodeLang = 'text'): string[] {
  return code.replace(/\n$/, '').split('\n').map((line) => passes[lang](esc(line)));
}

/** Guesses the language from a file path or label, e.g. "src/types/schema.ts". */
export function langFromPath(path = ''): CodeLang {
  const ext = path.match(/\.(\w+)(\s|$)/)?.[1];
  if (ext === 'ts' || ext === 'tsx' || ext === 'mjs' || ext === 'js') return 'ts';
  if (ext === 'json') return 'json';
  if (ext === 'css') return 'css';
  if (ext === 'mdx' || ext === 'md') return 'mdx';
  return 'text';
}
