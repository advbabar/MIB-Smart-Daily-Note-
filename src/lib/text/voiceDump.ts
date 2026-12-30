import { addDays, weekday, YMD } from '../calendar/dates';

/** Offline rule-based parser for Banglish / Bangla / English "voice dumps". The user reviews every result. */
export type EventDraft = { title: string; day: YMD; hour: number | null; minute: number };

const latinDigits = (s: string) => s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c)));

const RELATIVE: [number, string[]][] = [
  [0, ['aj', 'aaj', 'ajke', 'today', 'tonight', 'আজ', 'আজকে']],
  [1, ['kal', 'kalke', 'agamikal', 'tomorrow', 'কাল', 'কালকে', 'আগামীকাল']],
  [2, ['porshu', 'poroshu', 'পরশু']],
];
const WEEKDAYS: string[][] = [
  ['sunday', 'robibar', 'রবিবার'], ['monday', 'shombar', 'sombar', 'সোমবার'], ['tuesday', 'mongolbar', 'মঙ্গলবার'],
  ['wednesday', 'budhbar', 'বুধবার'], ['thursday', 'brihospotibar', 'বৃহস্পতিবার'], ['friday', 'shukrobar', 'sukrobar', 'শুক্রবার'],
  ['saturday', 'shonibar', 'sonibar', 'শনিবার'],
];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const PERIODS = {
  morning: ['shokal', 'sokal', 'morning', 'সকাল', 'সকালে', 'ভোর', 'ভোরে'],
  noon: ['dupur', 'dupure', 'noon', 'দুপুর', 'দুপুরে'],
  evening: ['bikal', 'bikale', 'shondha', 'sondha', 'evening', 'afternoon', 'বিকাল', 'বিকালে', 'বিকেল', 'বিকেলে', 'সন্ধ্যা', 'সন্ধ্যায়'],
  night: ['raat', 'rat', 'rate', 'raate', 'night', 'tonight', 'রাত', 'রাতে'],
};

function findDay(words: string[], text: string, today: YMD): YMD | null {
  for (const [n, list] of RELATIVE) if (words.some((w) => list.includes(w))) return addDays(today, n);
  const wd = WEEKDAYS.findIndex((names) => words.some((w) => names.includes(w)));
  if (wd >= 0) return addDays(today, (wd - weekday(today) + 7) % 7 || 7);
  const m = text.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS.join('|')})`, 'i'));
  if (m) {
    const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
    const d = Number(m[1]);
    const past = month < today.m || (month === today.m && d < today.d);
    const y = today.y + (past ? 1 : 0);
    const check = new Date(y, month - 1, d);
    if (check.getMonth() === month - 1) return { y, m: month, d };
  }
  return null;
}

function findTime(words: string[], text: string) {
  const m =
    text.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?/i) ??
    text.match(/\b(\d{1,2})()\s*(am|pm)\b/i) ??
    text.match(/(\d{1,2})()\s*(?:tay|taay|ta|te|baje|bajey|টায়|টায়|টা|টার|টে|বাজে)(?![a-z])/i) ??
    text.match(/\bat (\d{1,2})()\b/i);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2] || 0);
  if (hour > 23 || minute > 59) return null;
  const ap = m[3]?.toLowerCase();
  const has = (p: keyof typeof PERIODS) => words.some((w) => PERIODS[p].includes(w));
  if (ap) hour = (hour % 12) + (ap === 'pm' ? 12 : 0);
  else if (hour <= 12) {
    if (has('morning')) hour %= 12;
    else if (has('night')) hour = hour === 12 ? 0 : hour >= 5 ? hour + 12 : hour;
    else if (has('evening')) hour = (hour % 12) + 12;
    else if (has('noon')) hour = hour >= 10 ? hour : hour + 12;
    else if (hour >= 1 && hour <= 6) hour += 12; // "5 tay" with no hint: afternoon
  }
  return { hour, minute };
}

export function parseVoiceDump(input: string, today: YMD): EventDraft[] {
  const drafts: EventDraft[] = [];
  for (const sentence of input.split(/[\n।!?;]+|\.(?=\s|$)/u)) {
    const title = sentence.trim();
    if (!title) continue;
    const text = latinDigits(title).toLowerCase();
    const words = text.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    const day = findDay(words, text, today);
    const time = findTime(words, text);
    if (day || time) drafts.push({ title, day: day ?? today, hour: time?.hour ?? null, minute: time?.minute ?? 0 });
  }
  return drafts;
}
