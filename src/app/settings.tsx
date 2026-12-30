import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button, Card, Chip, Input, P, Screen, s, Toggle } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { loadSettings, saveSetting, Settings } from '../db/settings';
import { METHODS } from '../lib/prayer';
import { connect, disconnect, sync, syncStatus } from '../services/google';
import { billing } from '../services/billing';
import { deleteAllData, shareBackup } from '../services/dataControl';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [loaded, reload] = useLoad(async () => ({ settings: await loadSettings(db), status: await syncStatus(db) }), 'settings');
  const [busy, setBusy] = useState(false);
  if (!loaded) return null;
  const { settings: data, status } = loaded;

  async function google(job: () => Promise<unknown>) {
    setBusy(true);
    try { await job(); } catch (e) { Alert.alert('Google Calendar', (e as Error).message); }
    finally { setBusy(false); reload(); }
  }
  const askConnect = () =>
    Alert.alert('Connect Google Calendar?', 'Events already on this phone will be uploaded to your primary Google calendar, and your Google events will be copied to this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', onPress: () => google(() => connect(db)) },
    ]);
  const askDisconnect = () =>
    Alert.alert('Disconnect?', 'Google events are removed from this phone, including edits not yet synced. Nothing is deleted in Google Calendar.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => google(() => disconnect(db)) },
    ]);
  const set = async <K extends keyof Settings>(k: K, v: Settings[K]) => { await saveSetting(db, k, v); reload(); };

  const wipe = () =>
    Alert.alert('Delete all data?', 'All notes, events, settings and cached exports on this phone will be erased. Files you already shared are not affected.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: async () => {
        try {
          if (data.googleEmail) await disconnect(db).catch(console.error); // never blocks deletion
          await deleteAllData(db); router.dismissTo('/'); Alert.alert('All data deleted');
        }
        catch (e) { Alert.alert('Deletion failed', (e as Error).message); }
      } },
    ]);

  return (
    <Screen>
      <Card title="Google Calendar">
        {data.googleEmail ? (
          <>
            <P>{data.googleEmail}</P>
            <P dim>{status?.last_synced_at ? `Last synced ${new Date(status.last_synced_at).toLocaleString()}` : 'Not synced yet'}</P>
            {status?.last_error ? <P dim>{status.last_error}</P> : null}
            <Button label={busy ? 'Working…' : 'Sync now'} disabled={busy} onPress={() => google(() => sync(db))} />
            <Button kind="ghost" label="Disconnect" disabled={busy} onPress={askDisconnect} />
          </>
        ) : <Button label={busy ? 'Working…' : 'Connect Google Calendar'} disabled={busy} onPress={askConnect} />}
      </Card>
      <Card title="Hijri date offset">
        <View style={s.wrap}>
          {[-2, -1, 0, 1, 2].map((n) => <Chip key={n} label={n > 0 ? `+${n}` : String(n)} on={data.hijriOffset === n} onPress={() => set('hijriOffset', n)} />)}
        </View>
        <P dim>Match the date announced by your local moon-sighting committee.</P>
      </Card>
      <Card title="Prayer times">
        <View style={s.wrap}>{METHODS.map((m) => <Chip key={m} label={m} on={data.method === m} onPress={() => set('method', m)} />)}</View>
        <Toggle label="Hanafi Asr" value={data.hanafi} onChange={(v) => set('hanafi', v)} />
        <Location key={`${data.lat},${data.lng}`} lat={data.lat} lng={data.lng} onSave={async (lat, lng) => { await set('lat', lat); await set('lng', lng); }} />
      </Card>
      <Card title="AI">
        <Toggle label="Allow sending text to cloud AI" value={data.aiConsent} onChange={(v) => set('aiConsent', v)} />
      </Card>
      <Card title="Backup and plan">
        <Button kind="ghost" label="Export backup (JSON, not encrypted)" onPress={() => shareBackup(db).catch((e) => Alert.alert('Backup failed', e.message))} />
        <P dim>Plan: Free. {billing.isAvailable ? '' : 'Purchases are not available in this version.'}</P>
      </Card>
      <Card title="Information">
        {([['About', '/about'], ['Support', '/support'], ['Privacy Policy', '/privacy'], ['AI Data Disclosure', '/ai-disclosure'], ['Legal', '/legal']] as const).map(([label, href]) => (
          <Button key={href} kind="ghost" label={label} onPress={() => router.push(href)} />
        ))}
      </Card>
      <Card title="Danger zone">
        <Button kind="danger" label="Delete all my data" onPress={wipe} />
      </Card>
    </Screen>
  );
}

function Location({ lat, lng, onSave }: { lat: number; lng: number; onSave: (a: number, b: number) => void }) {
  const [a, setA] = useState(String(lat));
  const [b, setB] = useState(String(lng));
  const save = () => {
    const x = Number(a), y = Number(b);
    if (!a.trim() || !b.trim() || !(Math.abs(x) <= 60) || !(Math.abs(y) <= 180)) return Alert.alert('Enter latitude (-60 to 60) and longitude (-180 to 180)');
    onSave(x, y);
  };
  return (
    <>
      <P dim>Location (default: Dhaka)</P>
      <View style={s.row}>
        <Input value={a} onChangeText={setA} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} />
        <Input value={b} onChangeText={setB} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} />
        <Button label="Save" onPress={save} />
      </View>
    </>
  );
}
