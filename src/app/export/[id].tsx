import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ComponentRef, useRef, useState } from 'react';
import { Alert, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { MarkdownView } from '../../components/MarkdownView';
import { Button, Card, Chip, P, Screen, s, Toggle } from '../../components/ui';
import { useLoad } from '../../components/useLoad';
import { APP_NAME, DEVELOPER } from '../../config/developer';
import { getNote } from '../../db/notes';
import { loadSettings } from '../../db/settings';
import { fromDate } from '../../lib/calendar/dates';
import { triDate } from '../../lib/calendar/triDate';
import { sharePdf, shareFile } from '../../lib/export/pdf';
import { direction } from '../../lib/text/direction';
import { extractRefs } from '../../lib/text/markdown';
import { redact, unmark } from '../../lib/text/redact';
import { C } from '../../theme';

const RATIOS = { '1:1': 1, '4:5': 5 / 4, '9:16': 16 / 9 } as const;
const PX = 1080;

export default function Export() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [ratio, setRatio] = useState<keyof typeof RATIOS>('4:5');
  const [hide, setHide] = useState(false);
  const [footer, setFooter] = useState(true);
  const [watermark, setWatermark] = useState(false);
  const [busy, setBusy] = useState(false);
  const [room, setRoom] = useState(0);
  const [needed, setNeeded] = useState(0);
  const width = Math.min(useWindowDimensions().width - 28, 420);
  const [data] = useLoad(async () => ({ note: await getNote(db, id), settings: await loadSettings(db) }), id);
  if (!data?.note) return null;

  const { note, settings } = data;
  const dates = triDate(fromDate(new Date(note.created_at)), settings.hijriOffset);
  const clean = hide ? redact : unmark;
  const title = clean(note.title || 'Untitled');
  const height = Math.round(width * RATIOS[ratio]);
  const k = width / 360;
  const clipped = needed > room + 1;

  async function run(job: () => Promise<void>) {
    setBusy(true);
    try { await job(); } catch (e) { Alert.alert('Export failed', (e as Error).message); } finally { setBusy(false); }
  }

  const jpg = () => run(async () => {
    const uri = await captureRef(card, { format: 'jpg', quality: 0.95, width: PX, height: Math.round(PX * RATIOS[ratio]), result: 'tmpfile' });
    await shareFile(uri, `MIB-card-${Date.now()}.jpg`, 'image/jpeg');
  });

  return (
    <Screen>
      <Card>
        <View style={s.wrap}>
          {(Object.keys(RATIOS) as (keyof typeof RATIOS)[]).map((r) => <Chip key={r} label={r} on={r === ratio} onPress={() => setRatio(r)} />)}
        </View>
        <Toggle label="Hide private details" value={hide} onChange={setHide} />
        <P dim>Masks ||marked text||, emails and long numbers. Names and addresses are only masked if you mark them. Check the preview.</P>
        <Toggle label="Watermark" value={watermark} onChange={setWatermark} />
        <Toggle label="Developer footer on image" value={footer} onChange={setFooter} />
      </Card>
      <View ref={card} collapsable={false} style={{ width, height, alignSelf: 'center', backgroundColor: '#fff', padding: 20 * k, gap: 8 * k }}>
        <Text allowFontScaling={false} numberOfLines={2} style={{ fontSize: 21 * k, fontWeight: '700', color: C.text, writingDirection: direction(title) }}>{title}</Text>
        <View style={{ borderBottomWidth: 2, borderColor: C.accent, paddingBottom: 6 * k }}>
          {[dates.gregorian, dates.bangla, dates.hijri].map((d) => <Text key={d} allowFontScaling={false} style={{ fontSize: 10 * k, color: C.dim }}>{d}</Text>)}
        </View>
        <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
          <View style={{ position: 'absolute', left: 0, right: 0 }} onLayout={(e) => setNeeded(e.nativeEvent.layout.height)}>
            <MarkdownView source={clean(note.body)} scale={k} />
          </View>
        </View>
        {clipped ? <Text allowFontScaling={false} style={{ fontSize: 10 * k, color: C.warn, textAlign: 'center' }}>… continued in the full note</Text> : null}
        {watermark ? (
          <Text allowFontScaling={false} pointerEvents="none" style={{ position: 'absolute', top: height * 0.48, left: 0, right: 0, textAlign: 'center', fontSize: 24 * k, color: C.accent, opacity: 0.12, transform: [{ rotate: '-30deg' }] }}>
            {APP_NAME}
          </Text>
        ) : null}
        {footer ? (
          <Text allowFontScaling={false} style={{ fontSize: 8 * k, color: C.dim, textAlign: 'center' }}>
            {APP_NAME} • {DEVELOPER.name}{'\n'}{DEVELOPER.email} • {DEVELOPER.facebook}
          </Text>
        ) : null}
      </View>
      {clipped ? <P dim>The note is too long for this card. Try 9:16, or export a PDF.</P> : null}
      <Button label="Share JPG" disabled={busy} onPress={jpg} />
      <Button label="Share PDF (full note)" disabled={busy}
        onPress={() => run(() => sharePdf({ title: note.title, body: note.body, tags: extractRefs(note.body).tags, dates }, hide, watermark))} />
    </Screen>
  );
}
