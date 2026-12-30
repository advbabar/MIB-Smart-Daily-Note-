import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DayPanel } from '../../components/DayPanel';
import { Button, Card, P, Screen, s } from '../../components/ui';
import { SyncBanner } from '../../components/SyncBanner';
import { useLoad, useSync } from '../../components/useLoad';
import { coversDay, eventsBetween } from '../../db/events';
import { loadSettings } from '../../db/settings';
import { syncStatus } from '../../services/google';
import { toBangla, toBanglaDigits } from '../../lib/calendar/bangla';
import { fromDate, isoDay, weekday, YMD } from '../../lib/calendar/dates';
import { toHijri } from '../../lib/calendar/hijri';
import { GREG_MONTHS, triDate } from '../../lib/calendar/triDate';
import { C } from '../../theme';

export default function CalendarTab() {
  const db = useSQLiteContext();
  const today = fromDate(new Date());
  const [sel, setSel] = useState<YMD>(today);
  const { y, m } = sel;
  const count = new Date(y, m, 0).getDate();
  const from = isoDay({ y, m, d: 1 });
  const to = isoDay({ y, m, d: count });
  const [data, reload] = useLoad(async () => ({ settings: await loadSettings(db), events: await eventsBetween(db, from, to), status: await syncStatus(db) }), from);
  const syncNow = useSync(reload);
  if (!data) return null;

  const cells: (number | null)[] = [...Array(weekday({ y, m, d: 1 })).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const move = (step: number) => {
    const t = new Date(y, m - 1 + step, 1);
    setSel(fromDate(t));
  };
  const d = triDate(sel, data.settings.hijriOffset);

  return (
    <Screen>
      <SyncBanner status={data.status} onChange={reload} />
      <Card>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Button kind="ghost" label="‹" onPress={() => move(-1)} />
          <Text style={s.h}>{GREG_MONTHS[m - 1]} {y}</Text>
          <Button kind="ghost" label="›" onPress={() => move(1)} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => <Text key={w} style={[s.dim, { width: '14.28%', textAlign: 'center' }]}>{w}</Text>)}
          {cells.map((day, i) => {
            if (!day) return <View key={i} style={{ width: '14.28%' }} />;
            const ymd = { y, m, d: day };
            const on = day === sel.d;
            const color = on ? '#fff' : C.dim;
            return (
              <Pressable key={i} onPress={() => setSel(ymd)} accessibilityLabel={triDate(ymd, data.settings.hijriOffset).gregorian}
                style={{ width: '14.28%', alignItems: 'center', paddingVertical: 4, borderRadius: 8, backgroundColor: on ? C.accent : 'transparent', borderWidth: 1, borderColor: isoDay(ymd) === isoDay(today) ? C.accent : 'transparent' }}>
                <Text allowFontScaling={false} style={{ fontSize: 16, color: on ? '#fff' : C.text }}>{day}</Text>
                <Text allowFontScaling={false} style={{ fontSize: 9, color }}>{toBanglaDigits(toBangla(ymd).day)} · {toHijri(ymd, data.settings.hijriOffset).day}</Text>
                <Text allowFontScaling={false} style={{ fontSize: 9, color: on ? '#fff' : C.accent }}>{data.events.some((e) => coversDay(e, isoDay(ymd))) ? '●' : ' '}</Text>
              </Pressable>
            );
          })}
        </View>
        <P dim>Small numbers: Bangla date · Hijri date</P>
      </Card>
      <Card>
        <P>{d.gregorian}</P>
        <P>{d.bangla}</P>
        <Text style={[s.p, { writingDirection: 'rtl', textAlign: 'right' }]}>{d.hijri}</Text>
      </Card>
      <DayPanel key={isoDay(sel)} day={sel} events={data.events.filter((e) => coversDay(e, isoDay(sel)))} settings={data.settings} onChange={() => { reload(); syncNow(); }} />
    </Screen>
  );
}
