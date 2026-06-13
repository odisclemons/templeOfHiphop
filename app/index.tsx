import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createSong, deleteSong, listSongs } from '../lib/db';
import { theme } from '../lib/theme';
import { Song } from '../lib/types';

export default function SongList() {
  const router = useRouter();
  const [songs, setSongs] = useState<Song[]>([]);
  const [query, setQuery] = useState('');

  const reload = useCallback(() => {
    listSongs().then(setSongs).catch((e) => console.error(e));
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const onNew = useCallback(async () => {
    const id = await createSong('Untitled');
    router.push(`/song/${id}`);
  }, [router]);

  const onDelete = useCallback(
    (song: Song) => {
      Alert.alert('Delete song', `Delete "${song.title || 'Untitled'}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSong(song.id);
            reload();
          },
        },
      ]);
    },
    [reload],
  );

  const q = query.trim().toLowerCase();
  const filtered = q
    ? songs.filter(
        (s) =>
          s.title.toLowerCase().includes(q) || s.lyrics.toLowerCase().includes(q),
      )
    : songs;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.search}
          placeholder="Search lyrics…"
          placeholderTextColor={theme.textDim}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={
          filtered.length === 0 ? styles.emptyWrap : styles.listContent
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {q ? 'No matching lyrics.' : 'No songs yet.\nTap + to write one.'}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/song/${item.id}`)}
            onLongPress={() => onDelete(item)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title || 'Untitled'}
              </Text>
              <Text style={styles.cardPreview} numberOfLines={1}>
                {item.lyrics.replace(/\n+/g, ' ').trim() || 'Empty'}
              </Text>
            </View>
            <Pressable hitSlop={10} onPress={() => onDelete(item)}>
              <Text style={styles.delete}>✕</Text>
            </Pressable>
          </Pressable>
        )}
      />

      <Pressable style={styles.fab} onPress={onNew}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  searchRow: { padding: 12 },
  search: {
    backgroundColor: theme.surface2,
    color: theme.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  listContent: { paddingHorizontal: 12, paddingBottom: 96 },
  emptyWrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { color: theme.textDim, textAlign: 'center', fontSize: 16, lineHeight: 24 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.border,
  },
  cardTitle: { color: theme.text, fontSize: 17, fontWeight: '700' },
  cardPreview: { color: theme.textDim, fontSize: 14, marginTop: 4 },
  delete: { color: theme.textDim, fontSize: 18, paddingLeft: 12 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 32, lineHeight: 36, fontWeight: '300' },
});
