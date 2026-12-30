/** Calendar-day helpers. All maths is on local Y/M/D, so time zones and DST cannot shift a day. */
export type YMD = { y: number; m: number; d: number }; // m: 1-12

export const fromDate = (date: Date): YMD => ({ y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() });
export const toDate = ({ y, m, d }: YMD, hh = 12, mm = 0) => new Date(y, m - 1, d, hh, mm);
export const dayNumber = ({ y, m, d }: YMD) => Date.UTC(y, m - 1, d) / 86400000;
export const addDays = (ymd: YMD, n: number): YMD => {
  const t = new Date((dayNumber(ymd) + n) * 86400000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = ({ y, m, d }: YMD) => `${y}-${pad(m)}-${pad(d)}`;
export const parseIsoDay = (s: string): YMD => {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
};
export const hhmm = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
export const weekday = (ymd: YMD) => new Date(dayNumber(ymd) * 86400000).getUTCDay(); // 0 = Sunday
