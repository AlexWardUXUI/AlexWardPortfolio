/**
 * Turns a props interface from schema.ts into annotated code: the JSDoc comments come out
 * of the code and become numbered notes beside it, one per documented prop.
 */
import type { CodeNote } from '../types/schema';

export interface AnnotatedSource {
  code: string;
  notes: CodeNote[];
}

export function annotateProps(source: string): AnnotatedSource {
  const out: string[] = [];
  const notes: CodeNote[] = [];
  let pending: string[] = [];
  let inComment = false;

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('/**') || inComment) {
      const text = line.replace(/^\/\*\*\s?/, '').replace(/^\*\s?/, '').replace(/\s?\*\/$/, '').trim();
      if (text) pending.push(text);
      inComment = !line.endsWith('*/');
      continue;
    }
    out.push(raw);
    const prop = line.match(/^(\w+)(\?)?:/);
    if (prop && pending.length) {
      notes.push({
        line: out.length,
        title: prop[1] ?? '',
        tag: prop[2] ? 'optional' : 'required',
        text: pending.join(' '),
      });
    }
    pending = [];
  }

  return { code: out.join('\n'), notes };
}
