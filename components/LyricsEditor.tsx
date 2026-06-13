import { StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../lib/theme';

type Props = {
  title: string;
  lyrics: string;
  onChangeTitle: (t: string) => void;
  onChangeLyrics: (t: string) => void;
};

export default function LyricsEditor({
  title,
  lyrics,
  onChangeTitle,
  onChangeLyrics,
}: Props) {
  const lines = lyrics.trim() ? lyrics.trim().split(/\n/).length : 0;
  const words = lyrics.trim() ? lyrics.trim().split(/\s+/).length : 0;

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.title}
        value={title}
        onChangeText={onChangeTitle}
        placeholder="Title"
        placeholderTextColor={theme.textDim}
      />
      <Text style={styles.meta}>
        {lines} {lines === 1 ? 'line' : 'lines'} · {words}{' '}
        {words === 1 ? 'word' : 'words'}
      </Text>
      <TextInput
        style={styles.lyrics}
        value={lyrics}
        onChangeText={onChangeLyrics}
        placeholder="Drop your bars here…"
        placeholderTextColor={theme.textDim}
        multiline
        textAlignVertical="top"
        scrollEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  title: {
    color: theme.text,
    fontSize: 24,
    fontWeight: '800',
    paddingVertical: 6,
  },
  meta: { color: theme.textDim, fontSize: 12, marginBottom: 8 },
  lyrics: {
    flex: 1,
    color: theme.text,
    fontSize: 18,
    lineHeight: 28,
  },
});
