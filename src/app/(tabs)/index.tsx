import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Text } from 'react-native';
import { DayPanel } from '../../components/DayPanel';
import { Button, Card, P, Screen, s } from '../../components/ui';
import { SyncBanner } from '../../components/SyncBanner';
import { useLoad, useSync } from '../../components/useLoad';
import { eventsBetween } from '../../db/events';
import { createNote, listNotes } from '../../db/notes';
import { loadSettings } from '../../db/settings';
import { syncStatus } from '../../services/google';
import { fromDate, isoDay } from '../../lib/calendar/dates';
import { triDate } from '../../lib/calendar/triDate';

export default function Today() {
  const db = useSQLiteContext();
  const today = fromDate(new Date());
  const key = isoDay(today);
  const [data, reload] = useLoad(async () => ({
    settings: await loadSettings(db),
    events: await eventsBetween(db, key, key),
    notes: (await listNotes(db)).slice(0, 3),
    status: await syncStatus(db),
  }), key);
  const syncNow = useSync(reload);
  if (!data) return null;
  const d = triDate(today, data.settings.hijriOffset);
  return (
    <Screen>
      <SyncBanner status={data.status} onChange={() => { reload(); syncNow(); }} />
      <Card>
        <Text style={[s.h, { fontSize: 20 }]}>{d.gregorian}</Text>
        <Text style={s.p}>{d.bangla}</Text>
        <Text style={[s.p, { writingDirection: 'rtl', textAlign: 'right' }]}>{d.hijri}</Text>
      </Card>
      <DayPanel day={today} events={data.events} settings={data.settings} onChange={reload} />
      <Card title="Recent notes">
        {data.notes.map((n) => (
          <Button key={n.id} kind="ghost" label={n.title || n.body.slice(0, 40) || 'Untitled'} onPress={() => router.push(`/note/${n.id}`)} />
        ))}
        {data.notes.length === 0 ? <P dim>No notes yet.</P> : null}
        <Button label="New note" onPress={async () => router.push(`/note/${await createNote(db)}`)} />
      </Card>
    </Screen>
  );
}
