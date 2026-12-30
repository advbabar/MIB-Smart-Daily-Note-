import { describe, expect, it } from 'vitest';
import { toBangla } from '../src/lib/calendar/bangla';
import { addDays } from '../src/lib/calendar/dates';
import { toHijri } from '../src/lib/calendar/hijri';
import { buildPdfHtml } from '../src/lib/export/html';
import { conflicts, prayerTimes } from '../src/lib/prayer';
import { direction } from '../src/lib/text/direction';
import { extractRefs } from '../src/lib/text/markdown';
import { redact } from '../src/lib/text/redact';
import { parseVoiceDump } from '../src/lib/text/voiceDump';

const d = (y: number, m: number, day: number) => ({ y, m, d: day });

describe('Bangla calendar', () => {
  it.each([
    [d(2026, 4, 14), 1, 1, 1433], [d(2026, 4, 13), 30, 12, 1432], [d(2026, 12, 16), 1, 9, 1433],
    [d(2026, 12, 30), 15, 9, 1433], [d(2027, 2, 21), 8, 11, 1433], [d(2026, 3, 26), 12, 12, 1432],
    [d(2028, 3, 14), 30, 11, 1434], [d(2028, 3, 15), 1, 12, 1434],
  ])('%o', (g, day, month, year) => expect(toBangla(g)).toEqual({ day, month, year }));
});

describe('Hijri', () => {
  it('matches known tabular dates', () => {
    expect(toHijri(d(2000, 1, 1))).toEqual({ day: 24, month: 9, year: 1420 });
    expect(toHijri(d(2026, 12, 30))).toEqual({ day: 20, month: 7, year: 1448 });
  });
  it('applies and clamps the offset', () => {
    expect(toHijri(d(2026, 12, 30), -1).day).toBe(19);
    expect(toHijri(d(2026, 12, 30), 9)).toEqual(toHijri(addDays(d(2026, 12, 30), 2)));
  });
  it('advances without gaps for ten years', () => {
    let prev = toHijri(d(2025, 1, 1));
    for (let i = 1; i < 3650; i++) {
      const h = toHijri(addDays(d(2025, 1, 1), i));
      expect(h.day === prev.day + 1 || (h.day === 1 && prev.day >= 29)).toBe(true);
      prev = h;
    }
  });
});

describe('text', () => {
  it('picks direction per block', () => {
    expect(direction('مرحبا')).toBe('rtl');
    expect(direction('১. বাংলা')).toBe('ltr');
    expect(direction('123 - السلام')).toBe('rtl');
  });
  it('extracts links and tags, not headings, URLs or code', () => {
    expect(extractRefs('# Title\n#court #মামলা [[Client A]] http://x.com/#frag\n```\n#no [[no]]\n```'))
      .toEqual({ links: ['Client A'], tags: ['court', 'মামলা'] });
  });
  it('masks private details', () => {
    const out = redact('Call 01712-345678 or ০১৭১২৩৪৫৬৭৮, a.b@x.com, ||secret name||. Date 2026-12-30, room 12.');
    for (const s of ['01712', '০১৭', 'a.b@x.com', 'secret', 'name']) expect(out).not.toContain(s);
    expect(out).toContain('2026-12-30, room 12');
  });
  it('escapes HTML and masks in the PDF', () => {
    const html = buildPdfHtml({ title: '<img src=x>', body: 'مرحبا\n\n||hidden||', tags: [], dates: { gregorian: 'g', bangla: 'b', hijri: 'h' } }, { latin: '', bengali: '', arabic: '' }, true);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('hidden');
    expect(html).toContain('<p dir="rtl">');
    expect(html).toContain('adv.babar@yahoo.com');
  });
});

describe('voice dump', () => {
  const today = d(2026, 12, 30); // Wednesday
  it('reads Banglish and Bangla', () => {
    const r = parseVoiceDump('kal bikal 5 tay client meeting. পরশু সকাল ১০টায় কোর্টে যেতে হবে। buy milk', today);
    expect(r.map((e) => [e.day, e.hour])).toEqual([[d(2026, 12, 31), 17], [d(2027, 1, 1), 10]]);
  });
  it('reads weekdays, month dates and clock times', () => {
    const r = parseVoiceDump('friday raat 9 ta dinner\nhearing 5 january at 10:30 am', today);
    expect(r[0]).toMatchObject({ day: d(2027, 1, 1), hour: 21 });
    expect(r[1]).toMatchObject({ day: d(2027, 1, 5), hour: 10, minute: 30 });
  });
});

describe('prayer', () => {
  const cfg = { lat: 23.8103, lng: 90.4125, method: 'Karachi' as const, hanafi: true, bufferMin: 20 };
  it('orders the five prayers and flags overlaps', () => {
    const p = prayerTimes(d(2026, 12, 30), cfg);
    expect(p.map((x) => x.time.getTime())).toEqual(p.map((x) => x.time.getTime()).sort((a, b) => a - b));
    const t = p[2].time.getTime();
    expect(conflicts(t - 600000, t + 600000, p, 20).map((x) => x.name)).toEqual(['Asr']);
    expect(conflicts(t + 20 * 60000, t + 30 * 60000, p, 20)).toEqual([]);
    expect(prayerTimes(d(2027, 1, 1), cfg)[1].name).toBe('Jumuah');
  });
});
