import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LyricsEditor from '../../components/LyricsEditor';
import MediaPanel from '../../components/MediaPanel';
import { getSong, updateSong } from '../../lib/db';
import { theme } from '../../lib/theme';

const AUTOSAVE_MS = 700;

export default function SongScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const songId = Number(params.id);

  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState('');
  const [lyrics, setLyrics] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ title?: string; lyrics?: string }>({});

  useEffect(() => {
    let cancelled = false;
    getSong(songId).then((s) => {
      if (cancelled || !s) return;
      setTitle(s.title);
      setLyrics(s.lyrics);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [songId]);

  const flush = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (Object.keys(pending.current).length === 0) return;
    const fields = pending.current;
    pending.current = {};
    updateSong(songId, fields).catch((e) => console.error('save failed', e));
  }, [songId]);

  const queueSave = useCallback(
    (fields: { title?: string; lyrics?: string }) => {
      pending.current = { ...pending.current, ...fields };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, AUTOSAVE_MS);
    },
    [flush],
  );

  // Persist any pending edit when leaving the screen.
  useEffect(() => () => flush(), [flush]);

  const onChangeTitle = useCallback(
    (t: string) => {
      setTitle(t);
      queueSave({ title: t });
    },
    [queueSave],
  );

  const onChangeLyrics = useCallback(
    (t: string) => {
      setLyrics(t);
      queueSave({ lyrics: t });
    },
    [queueSave],
  );

  if (!loaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: title || 'Untitled' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <LyricsEditor
          title={title}
          lyrics={lyrics}
          onChangeTitle={onChangeTitle}
          onChangeLyrics={onChangeLyrics}
        />
        <MediaPanel songId={songId} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  loading: {
    flex: 1,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
