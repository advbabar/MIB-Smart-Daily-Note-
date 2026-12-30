import { useSQLiteContext } from 'expo-sqlite';
import { Alert } from 'react-native';
import { Button, Card, P, Screen } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { listNotes, purgeNote, restoreNote } from '../db/notes';

export default function Trash() {
  const db = useSQLiteContext();
  const [notes, reload] = useLoad(() => listNotes(db, { trashed: true }), 'trash');
  const purge = (id: string) =>
    Alert.alert('Delete forever?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await purgeNote(db, id); reload(); } },
    ]);
  return (
    <Screen>
      {notes?.length === 0 ? <P dim>Trash is empty.</P> : null}
      {notes?.map((n) => (
        <Card key={n.id} title={n.title || 'Untitled'}>
          <Button label="Restore" onPress={async () => { await restoreNote(db, n.id); reload(); }} />
          <Button kind="danger" label="Delete forever" onPress={() => purge(n.id)} />
        </Card>
      ))}
    </Screen>
  );
}
