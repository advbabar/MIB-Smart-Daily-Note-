import { useSQLiteContext } from 'expo-sqlite';
import { Text } from 'react-native';
import { dismissConflicts, SyncStatus } from '../services/google';
import { C } from '../theme';
import { Button, Card } from './ui';

export function SyncBanner({ status, onChange }: { status: SyncStatus | null; onChange: () => void }) {
  const db = useSQLiteContext();
  if (!status || (!status.conflicts && !status.last_error)) return null;
  return (
    <Card>
      {status.conflicts ? (
        <>
          <Text style={{ color: C.warn }}>{status.conflicts} change(s) clashed with Google Calendar. Google's version was kept; your edits are saved as "(phone copy)" where possible.</Text>
          <Button kind="ghost" label="Dismiss" onPress={async () => { await dismissConflicts(db); onChange(); }} />
        </>
      ) : null}
      {status.last_error ? <Text style={{ color: C.dim }}>Last sync failed: {status.last_error}</Text> : null}
    </Card>
  );
}
