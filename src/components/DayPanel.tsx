import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { addEvent, CalEvent, deleteEvent, updateEvent } from '../db/events';
import type { Settings } from '../db/settings';
import { hhmm, YMD } from '../lib/calendar/dates';
import { conflicts, prayerTimes } from '../lib/prayer';
import { C } from '../theme';
import { Button, Card, Input, P, s } from './ui';

/** Events and prayer-time markers for one day, with conflict alerts and quick add. */
export function DayPanel({ day, events, settings, onChange }: { day: YMD; events: CalEvent[]; settings: Settings; onChange: () => void }) {
  const db = useSQLiteContext();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const prayers = prayerTimes(day, settings);
  const reset = () => { setEditing(null); setTitle(''); setTime(''); };

  async function add() {
    const m = time.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!title.trim()) return Alert.alert('Add a title');
    if (time.trim() && (!m || +m[1] > 23 || +m[2] > 59)) return Alert.alert('Use 24-hour time, for example 17:30');
    if (editing) await updateEvent(db, editing, title.trim(), m ? { hour: +m[1], minute: +m[2] } : null);
    else await addEvent(db, { title: title.trim(), day, hour: m ? +m[1] : null, minute: m ? +m[2] : 0 });
    reset(); onChange();
  }

  const edit = (e: CalEvent) => {
    setEditing(e); setTitle(e.title); setTime(e.start_at ? hhmm(new Date(e.start_at)) : '');
  };

  const remove = (e: CalEvent) =>
    Alert.alert('Delete event?', e.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteEvent(db, e.id); reset(); onChange(); } },
    ]);

  return (
    <>
      <Card title="Prayer times">
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          {prayers.map((p) => (
            <View key={p.name} style={{ alignItems: 'center' }}>
              <Text style={s.dim}>{p.name}</Text>
              <Text style={s.p}>{hhmm(p.time)}</Text>
            </View>
          ))}
        </View>
        <P dim>Calculated for {settings.lat.toFixed(2)}, {settings.lng.toFixed(2)} ({settings.method}). Check your local mosque for jamaat times.</P>
      </Card>
      <Card title="Events">
        {events.length === 0 ? <P dim>No events.</P> : null}
        {events.map((e) => {
          const hit = e.start_at && e.end_at ? conflicts(e.start_at, e.end_at, prayers, settings.bufferMin) : [];
          return (
            <Pressable key={e.id} onPress={() => edit(e)} onLongPress={() => remove(e)}>
              <Text style={s.p}>{e.start_at ? hhmm(new Date(e.start_at)) : 'All day'}  {e.title}</Text>
              {hit.length ? (
                <Text style={{ color: C.warn, backgroundColor: C.warnBg, padding: 4, borderRadius: 6 }}>
                  ⚠ Overlaps {hit.map((p) => `${p.name} (${hhmm(p.time)})`).join(', ')}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
        {events.length ? <P dim>Tap to edit. Long-press to delete.</P> : null}
        <Input placeholder={editing ? 'Event title' : 'New event'} value={title} onChangeText={setTitle} />
        <View style={s.row}>
          <Input placeholder="HH:MM (blank = all day)" value={time} onChangeText={setTime} style={{ flex: 1 }}
            editable={!editing?.end_day} />
          <Button label={editing ? 'Save' : 'Add'} onPress={add} />
        </View>
        {editing?.end_day ? <P dim>This event spans several days, so only its title can be edited here.</P> : null}
        {editing ? <Button kind="ghost" label="Cancel edit" onPress={reset} /> : null}
      </Card>
    </>
  );
}
