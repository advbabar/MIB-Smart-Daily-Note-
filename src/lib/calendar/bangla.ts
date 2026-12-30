import { dayNumber, weekday, YMD } from './dates';

/** Bangladesh national calendar (Bangla Academy revision of 2019). Not the West Bengal panjika. */
export const BANGLA_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
export const BANGLA_WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export const toBanglaDigits = (n: number | string) => String(n).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[Number(c)]);

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function toBangla(ymd: YMD) {
  const afterNewYear = ymd.m > 4 || (ymd.m === 4 && ymd.d >= 14);
  const startYear = afterNewYear ? ymd.y : ymd.y - 1;
  let rest = dayNumber(ymd) - dayNumber({ y: startYear, m: 4, d: 14 });
  // Falgun falls in the following Gregorian year and takes its leap day.
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let month = 0;
  while (rest >= lengths[month]) rest -= lengths[month++];
  return { day: rest + 1, month: month + 1, year: startYear - 593 };
}

export function formatBangla(ymd: YMD) {
  const b = toBangla(ymd);
  return `${BANGLA_WEEKDAYS[weekday(ymd)]}, ${toBanglaDigits(b.day)} ${BANGLA_MONTHS[b.month - 1]} ${toBanglaDigits(b.year)}`;
}
