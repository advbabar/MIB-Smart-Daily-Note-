export type Inline = { type: 'text' | 'bold' | 'italic' | 'code' | 'link' | 'tag'; text: string };
export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'bullet' | 'quote' | 'paragraph' | 'code'; text: string }
  | { type: 'number'; n: string; text: string }
  | { type: 'check'; done: boolean; text: string };

export function parseBlocks(src: string): Block[] {
  const out: Block[] = [];
  let code: string[] | null = null;
  for (const line of src.replace(/\r\n?/g, '\n').split('\n')) {
    if (line.trim().startsWith('```')) {
      if (code) { out.push({ type: 'code', text: code.join('\n') }); code = null; } else code = [];
      continue;
    }
    if (code) { code.push(line); continue; }
    let m: RegExpMatchArray | null;
    if (!line.trim()) continue;
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) out.push({ type: 'heading', level: m[1].length as 1 | 2 | 3, text: m[2] });
    else if ((m = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/))) out.push({ type: 'check', done: m[1] !== ' ', text: m[2] });
    else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) out.push({ type: 'bullet', text: m[1] });
    else if ((m = line.match(/^\s*(\d+)[.)]\s+(.*)$/))) out.push({ type: 'number', n: m[1], text: m[2] });
    else if ((m = line.match(/^>\s?(.*)$/))) out.push({ type: 'quote', text: m[1] });
    else out.push({ type: 'paragraph', text: line });
  }
  if (code) out.push({ type: 'code', text: code.join('\n') });
  return out;
}

const INLINE = /\[\[([^\[\]\n]+)\]\]|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|(?<![^\s(])#([\p{L}\p{M}\p{N}_-]+)/gu;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ type: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ type: 'link', text: m[1].trim() });
    else if (m[2] !== undefined) out.push({ type: 'bold', text: m[2] });
    else if (m[3] !== undefined) out.push({ type: 'italic', text: m[3] });
    else if (m[4] !== undefined) out.push({ type: 'code', text: m[4] });
    else out.push({ type: 'tag', text: m[5] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: 'text', text: text.slice(last) });
  return out;
}

const uniq = (list: string[]) => {
  const seen = new Map<string, string>();
  for (const s of list) if (s && !seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s);
  return [...seen.values()];
};

/** Links and #tags written in the body (code blocks and inline code are ignored). */
export function extractRefs(body: string) {
  const inline = parseBlocks(body).filter((b) => b.type !== 'code').flatMap((b) => parseInline(b.text));
  return {
    links: uniq(inline.filter((i) => i.type === 'link').map((i) => i.text)),
    tags: uniq(inline.filter((i) => i.type === 'tag').map((i) => i.text)),
  };
}
