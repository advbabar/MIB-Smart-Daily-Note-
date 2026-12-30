import { formatBangla } from './bangla';
import { weekday, YMD } from './dates';
import { formatHijri } from './hijri';

export const GREG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function triDate(ymd: YMD, hijriOffset = 0) {
  return {
    gregorian: `${WEEKDAYS[weekday(ymd)]}, ${ymd.d} ${GREG_MONTHS[ymd.m - 1]} ${ymd.y}`,
    bangla: formatBangla(ymd),
    hijri: formatHijri(ymd, hijriOffset),
  };
}
