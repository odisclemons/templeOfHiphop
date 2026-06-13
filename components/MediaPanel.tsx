import * as DocumentPicker from 'expo-document-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { addMedia, deleteMedia, listMedia, setActiveMedia } from '../lib/db';
import { theme } from '../lib/theme';
import { Media } from '../lib/types';
import { getYoutubeId } from '../lib/youtube';
import LoopPlayer from './LoopPlayer';

export default function MediaPanel({ songId }: { songId: number }) {
  const [media, setMedia] = useState<Media[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [ytUrl, setYtUrl] = useState('');

  const reload = useCallback(() => {
    listMedia(songId).then(setMedia).catch((e) => console.error(e));
  }, [songId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const active = media.find((m) => m.is_active) ?? media[0] ?? null;

  const onAddYoutube = useCallback(async () => {
    const id = getYoutubeId(ytUrl);
    if (!id) {
      Alert.alert('Invalid link', 'Paste a YouTube URL or 11-character video id.');
      return;
    }
    await addMedia(songId, 'youtube', ytUrl.trim(), `YouTube · ${id}`);
    setYtUrl('');
    reload();
  }, [ytUrl, songId, reload]);

  const onPickAudio = useCallback(async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    await addMedia(songId, 'local', asset.uri, asset.name ?? 'Audio file');
    reload();
  }, [songId, reload]);

  const onSelect = useCallback(
    async (m: Media) => {
      await setActiveMedia(songId, m.id);
      reload();
    },
    [songId, reload],
  );

  const onDelete = useCallback(
    (m: Media) => {
      Alert.alert('Remove beat', `Remove "${m.label}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await deleteMedia(m.id);
            reload();
          },
        },
      ]);
    },
    [reload],
  );

  return (
    <View style={styles.panel}>
      <Pressable style={styles.header} onPress={() => setExpanded((e) => !e)}>
        <Text style={styles.headerTitle}>
          🎵 Beats{media.length ? ` · ${media.length}` : ''}
        </Text>
        <Text style={styles.headerActive} numberOfLines={1}>
          {active ? active.label : 'none attached'}
        </Text>
        <Text style={styles.chevron}>{expanded ? '▾' : '▸'}</Text>
      </Pressable>

      {expanded && (
        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          <View style={styles.addRow}>
            <TextInput
              style={styles.input}
              placeholder="Paste YouTube URL…"
              placeholderTextColor={theme.textDim}
              value={ytUrl}
              onChangeText={setYtUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable style={styles.addBtn} onPress={onAddYoutube}>
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
          <Pressable style={styles.fileBtn} onPress={onPickAudio}>
            <Text style={styles.fileBtnText}>＋ Pick local audio file</Text>
          </Pressable>

          {media.map((m) => {
            const isActive = active?.id === m.id;
            return (
              <Pressable
                key={m.id}
                style={[styles.mediaRow, isActive && styles.mediaRowActive]}
                onPress={() => onSelect(m)}
              >
                <Text style={styles.radio}>{isActive ? '◉' : '○'}</Text>
                <Text style={styles.mediaIcon}>
                  {m.type === 'youtube' ? '▶' : '♪'}
                </Text>
                <Text style={styles.mediaLabel} numberOfLines={1}>
                  {m.label}
                </Text>
                <Pressable hitSlop={10} onPress={() => onDelete(m)}>
                  <Text style={styles.remove}>✕</Text>
                </Pressable>
              </Pressable>
            );
          })}

          {active && (
            <View style={styles.playerWrap}>
              <LoopPlayer key={active.id} media={active} />
            </View>
          )}

          {media.length === 0 && (
            <Text style={styles.hint}>
              Attach a YouTube beat or a local audio file, then set A/B points to loop
              a section while you write.
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  headerTitle: { color: theme.text, fontWeight: '700', fontSize: 14 },
  headerActive: { color: theme.textDim, fontSize: 13, flex: 1 },
  chevron: { color: theme.textDim, fontSize: 14 },
  body: { maxHeight: 380, paddingHorizontal: 16, paddingBottom: 16 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  input: {
    flex: 1,
    backgroundColor: theme.surface2,
    color: theme.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  addBtn: {
    backgroundColor: theme.accent,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '700' },
  fileBtn: {
    backgroundColor: theme.surface2,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  fileBtnText: { color: theme.text, fontWeight: '600' },
  mediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 10,
  },
  mediaRowActive: { backgroundColor: theme.surface2 },
  radio: { color: theme.accent, fontSize: 16 },
  mediaIcon: { color: theme.textDim, fontSize: 14, width: 16 },
  mediaLabel: { color: theme.text, fontSize: 14, flex: 1 },
  remove: { color: theme.textDim, fontSize: 16 },
  playerWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  hint: { color: theme.textDim, fontSize: 13, lineHeight: 19, marginTop: 12 },
});
