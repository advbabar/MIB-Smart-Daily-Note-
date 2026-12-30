import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { MarkdownView } from '../../components/MarkdownView';
import { Button, Card, Input, P, Screen } from '../../components/ui';
import { useLoad } from '../../components/useLoad';
import { backlinks, createNote, findByTitle, getNote, purgeNote, saveNote, trashNote } from '../../db/notes';
import { direction } from '../../lib/text/direction';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Editor key={id} id={id} />;
}

function Editor({ id }: { id: string }) {
  const db = useSQLiteContext();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState(false);
  const draft = useRef({ title: '', body: '', dirty: false, gone: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [links, reloadLinks] = useLoad(async () => (title.trim() ? backlinks(db, title) : []), title);

  // Re-read on every focus: the same note may have been edited further up the stack.
  useFocusEffect(useCallback(() => {
    getNote(db, id).then((n) => {
      if (!n) return router.back();
      if (draft.current.dirty) return;
      draft.current = { title: n.title, body: n.body, dirty: false, gone: false };
      setTitle(n.title); setBody(n.body); setReady(true); reloadLinks();
    }).catch(console.error);
  }, [db, id]));

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const d = draft.current;
    if (!d.dirty || d.gone) return;
    d.dirty = false;
    await saveNote(db, id, d.title, d.body);
  }, [db, id]);

  // Save on the way out; drop a note that was never written in.
  useEffect(() => () => {
    const d = draft.current;
    if (d.gone) return;
    flush().then(async () => {
      const n = await getNote(db, id);
      if (n && !n.title.trim() && !n.body.trim()) await purgeNote(db, id);
    }).catch(console.error);
  }, [db, id, flush]);

  function edit(next: { title?: string; body?: string }) {
    Object.assign(draft.current, next, { dirty: true });
    if (next.title !== undefined) setTitle(next.title);
    if (next.body !== undefined) setBody(next.body);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush().catch(console.error), 600);
  }

  async function openLink(target: string) {
    await flush();
    const found = await findByTitle(db, target);
    router.push(`/note/${found?.id ?? (await createNote(db, target))}`);
  }

  const remove = () =>
    Alert.alert('Move to Trash?', 'You can restore it from Notes → Trash.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Move', style: 'destructive', onPress: async () => { await flush(); draft.current.gone = true; await trashNote(db, id); router.back(); } },
    ]);

  if (!ready) return null;
  return (
    <Screen>
      <Stack.Screen options={{ title: title || 'Note' }} />
      <Input placeholder="Title" value={title} onChangeText={(t) => edit({ title: t })} style={{ fontSize: 18, writingDirection: direction(title) }} />
      {preview ? (
        <Card><MarkdownView source={body} onLink={openLink} /></Card>
      ) : (
        <Input multiline value={body} onChangeText={(t) => edit({ body: t })}
          placeholder={'# Heading\n- [ ] task\n**bold**  #tag  [[Other note]]\n||private||'}
          style={{ minHeight: 260, textAlignVertical: 'top' }} />
      )}
      <Button kind="ghost" label={preview ? 'Edit' : 'Preview'} onPress={() => setPreview(!preview)} />
      <Button label="Export PDF / JPG" disabled={!title.trim() && !body.trim()} onPress={async () => { await flush(); router.push(`/export/${id}`); }} />
      {links?.length ? (
        <Card title="Linked from">
          {links.map((n) => <Button key={n.id} kind="ghost" label={n.title || 'Untitled'} onPress={async () => { await flush(); router.push(`/note/${n.id}`); }} />)}
        </Card>
      ) : null}
      <P dim>Saves automatically.</P>
      <Button kind="danger" label="Move to Trash" onPress={remove} />
    </Screen>
  );
}
