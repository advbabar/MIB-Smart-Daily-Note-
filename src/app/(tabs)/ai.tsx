import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Card, Input, P, Screen } from '../../components/ui';
import { useLoad } from '../../components/useLoad';
import { addEvent } from '../../db/events';
import { createNote } from '../../db/notes';
import { loadSettings } from '../../db/settings';
import { fromDate, isoDay } from '../../lib/calendar/dates';
import { EventDraft, parseVoiceDump } from '../../lib/text/voiceDump';
import { AI_PROXY_URL, summarize } from '../../services/aiProxy';

const pad = (n: number) => String(n).padStart(2, '0');

export default function AiHub() {
  const db = useSQLiteContext();
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState<EventDraft[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState('');
  const [settings] = useLoad(() => loadSettings(db), 'ai');

  async function save() {
    if (busy || !drafts) return;
    setBusy(true);
    try {
      const noteId = await createNote(db, `Voice dump ${isoDay(fromDate(new Date()))}`, text);
      for (const e of drafts) await addEvent(db, { ...e, noteId });
      setText(''); setDrafts(null);
      router.push(`/note/${noteId}`);
    } finally { setBusy(false); }
  }

  async function cloud() {
    setBusy(true);
    try { setSummary(await summarize(text, !!settings?.aiConsent)); }
    catch (e) { Alert.alert('AI', (e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <Card title="Voice dump → note and events">
        <P dim>Tap the mic on your keyboard and speak, or type. Banglish, বাংলা and English work. This parser runs on your phone.</P>
        <Input multiline placeholder="kal bikal 5 tay client meeting. পরশু সকাল ১০টায় কোর্টে যেতে হবে।" value={text}
          onChangeText={(t) => { setText(t); setDrafts(null); setSummary(''); }} style={{ minHeight: 110, textAlignVertical: 'top' }} />
        <Button label="Find events" disabled={!text.trim()} onPress={() => setDrafts(parseVoiceDump(text, fromDate(new Date())))} />
      </Card>
      {drafts ? (
        <Card title={`Review (${drafts.length} event${drafts.length === 1 ? '' : 's'})`}>
          {drafts.map((d, i) => (
            <Card key={i}>
              <P>{d.title}</P>
              <P dim>{isoDay(d.day)} · {d.hour === null ? 'All day' : `${pad(d.hour)}:${pad(d.minute)}`}</P>
              <Button kind="ghost" label="Remove" onPress={() => setDrafts(drafts.filter((_, j) => j !== i))} />
            </Card>
          ))}
          <Button label="Save note and events" disabled={busy} onPress={save} />
        </Card>
      ) : null}
      <Card title="Cloud AI">
        {AI_PROXY_URL ? (
          <>
            <P dim>Sends the text above to your AI backend. Requires consent in Settings.</P>
            <Button label={busy ? 'Working…' : 'Summarize'} disabled={busy || !text.trim()} onPress={cloud} />
            {summary ? <P>{summary}</P> : null}
          </>
        ) : <P dim>Not configured in this build. Nothing is sent anywhere.</P>}
        <Button kind="ghost" label="AI data disclosure" onPress={() => router.push('/ai-disclosure')} />
      </Card>
    </Screen>
  );
}
