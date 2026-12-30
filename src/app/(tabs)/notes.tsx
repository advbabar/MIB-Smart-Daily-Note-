import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Button, Chip, Input, P, s } from '../../components/ui';
import { useLoad } from '../../components/useLoad';
import { createNote, listNotes, listTags } from '../../db/notes';
import { direction } from '../../lib/text/direction';

export default function Notes() {
  const db = useSQLiteContext();
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [data] = useLoad(async () => ({ notes: await listNotes(db, { search, tag }), tags: await listTags(db) }), `${search}\u0000${tag}`);
  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
      data={data?.notes ?? []}
      keyExtractor={(n) => n.id}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <Input placeholder="Search notes" value={search} onChangeText={setSearch} />
          <View style={s.wrap}>
            {data?.tags.map((t) => <Chip key={t.name} label={`#${t.name}`} on={tag === t.name} onPress={() => setTag(tag === t.name ? '' : t.name)} />)}
          </View>
          <View style={s.row}>
            <View style={{ flex: 1 }}><Button label="New note" onPress={async () => router.push(`/note/${await createNote(db)}`)} /></View>
            <Button kind="ghost" label="Trash" onPress={() => router.push('/trash')} />
          </View>
        </View>
      }
      ListEmptyComponent={<P dim>No notes found.</P>}
      renderItem={({ item }) => {
        const title = item.title || 'Untitled';
        return (
          <Pressable style={s.card} onPress={() => router.push(`/note/${item.id}`)}>
            <Text style={[s.h, { writingDirection: direction(title) }]}>{title}</Text>
            <Text numberOfLines={2} style={[s.dim, { writingDirection: direction(item.body) }]}>{item.body.replace(/\|\|[\s\S]+?\|\|/g, '••••')}</Text>
          </Pressable>
        );
      }}
    />
  );
}
