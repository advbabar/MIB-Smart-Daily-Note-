import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import { toDate, YMD } from './calendar/dates';

export const METHODS = ['Karachi', 'MuslimWorldLeague', 'UmmAlQura', 'Egyptian', 'NorthAmerica'] as const;
export type Method = (typeof METHODS)[number];
export type PrayerConfig = { lat: number; lng: number; method: Method; hanafi: boolean; bufferMin: number };
export type Prayer = { name: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha' | 'Jumuah'; time: Date };

export function prayerTimes(day: YMD, cfg: PrayerConfig): Prayer[] {
  const params = CalculationMethod[cfg.method]();
  params.madhab = cfg.hanafi ? Madhab.Hanafi : Madhab.Shafi;
  const t = new PrayerTimes(new Coordinates(cfg.lat, cfg.lng), toDate(day), params);
  const friday = toDate(day).getDay() === 5;
  return [
    { name: 'Fajr', time: t.fajr },
    { name: friday ? 'Jumuah' : 'Dhuhr', time: t.dhuhr },
    { name: 'Asr', time: t.asr },
    { name: 'Maghrib', time: t.maghrib },
    { name: 'Isha', time: t.isha },
  ];
}

/** Prayers whose window [start, start + buffer) overlaps the event [start, end). */
export function conflicts(start: number, end: number, prayers: Prayer[], bufferMin: number): Prayer[] {
  return prayers.filter((p) => start < p.time.getTime() + bufferMin * 60000 && end > p.time.getTime());
}
