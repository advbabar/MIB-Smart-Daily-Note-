import { APP_NAME, DEVELOPER } from '../../config/developer';
import { direction } from '../text/direction';
import { Block, parseBlocks, parseInline } from '../text/markdown';
import { redact, unmark } from '../text/redact';

export type ExportNote = { title: string; body: string; tags: string[]; dates: { gregorian: string; bangla: string; hijri: string } };
export type FontData = { latin: string; bengali: string; arabic: string }; // base64 TTF

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const inline = (text: string) =>
  parseInline(text)
    .map((i) => {
      const s = escapeHtml(i.text);
      if (i.type === 'bold') return `<strong>${s}</strong>`;
      if (i.type === 'italic') return `<em>${s}</em>`;
      if (i.type === 'code') return `<code>${s}</code>`;
      if (i.type === 'tag') return `<span class="tag">#${s}</span>`;
      if (i.type === 'link') return `<u>${s}</u>`;
      return s;
    })
    .join('');

function block(b: Block) {
  const dir = `dir="${b.type === 'code' ? 'ltr' : direction(b.text)}"`;
  switch (b.type) {
    case 'heading': return `<h${b.level + 1} ${dir}>${inline(b.text)}</h${b.level + 1}>`;
    case 'bullet': return `<p ${dir} class="li">• ${inline(b.text)}</p>`;
    case 'number': return `<p ${dir} class="li">${b.n}. ${inline(b.text)}</p>`;
    case 'check': return `<p ${dir} class="li">${b.done ? '☑' : '☐'} ${inline(b.text)}</p>`;
    case 'quote': return `<blockquote ${dir}>${inline(b.text)}</blockquote>`;
    case 'code': return `<pre ${dir}>${escapeHtml(b.text)}</pre>`;
    default: return `<p ${dir}>${inline(b.text)}</p>`;
  }
}

const face = (name: string, data: string) =>
  `@font-face{font-family:'${name}';src:url(data:font/ttf;base64,${data}) format('truetype');}`;

export function buildPdfHtml(note: ExportNote, fonts: FontData, hide: boolean, watermark = false) {
  const clean = hide ? redact : unmark;
  const title = clean(note.title || 'Untitled');
  // The footer sits in <tfoot> so the print engine repeats it on every page.
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${face('MibLatin', fonts.latin)}${face('MibBengali', fonts.bengali)}${face('MibArabic', fonts.arabic)}
@page{size:A4;margin:16mm 14mm}
body{font-family:'MibLatin','MibBengali','MibArabic',sans-serif;font-size:12pt;line-height:1.6;color:#1b1b1f;margin:0}
table{width:100%;border-collapse:collapse}td{padding:0}
h1,h2,h3,h4,p,blockquote,pre{text-align:start;margin:0 0 8px;unicode-bidi:isolate}
h1{font-size:19pt;line-height:1.35}
.dates{border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:14px;font-size:10pt;color:#444}
.li{margin-bottom:3px}blockquote{border-inline-start:3px solid #0f766e;padding-inline-start:10px;color:#555}
pre{background:#f2f2f4;padding:8px;white-space:pre-wrap;font-size:10pt}.tag{color:#0f766e}
footer{border-top:1px solid #ccc;margin-top:12px;padding-top:6px;font-size:8pt;color:#666;text-align:center}
.mark{position:fixed;top:45%;left:0;right:0;text-align:center;transform:rotate(-30deg);font-size:34pt;color:#0f766e;opacity:.08}
</style></head><body>${watermark ? `<div class="mark">${escapeHtml(APP_NAME)}</div>` : ''}<table><tbody><tr><td>
<h1 dir="${direction(title)}">${escapeHtml(title)}</h1>
<div class="dates"><div>${escapeHtml(note.dates.gregorian)}</div><div>${escapeHtml(note.dates.bangla)}</div><div dir="rtl">${escapeHtml(note.dates.hijri)}</div>
${note.tags.length ? `<div class="tag">${note.tags.map((t) => '#' + escapeHtml(clean(t))).join(' ')}</div>` : ''}</div>
${parseBlocks(clean(note.body)).map(block).join('\n')}
</td></tr></tbody><tfoot><tr><td><footer>${escapeHtml(APP_NAME)} • Developer: ${escapeHtml(DEVELOPER.name)} • ${escapeHtml(DEVELOPER.email)} • ${escapeHtml(DEVELOPER.facebook)}</footer></td></tr></tfoot></table></body></html>`;
}
