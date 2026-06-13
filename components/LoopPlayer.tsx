import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { updateMediaLoop } from '../lib/db';
import { theme } from '../lib/theme';
import { Media } from '../lib/types';
import { getYoutubeId } from '../lib/youtube';
import LocalBeatPlayer from './player/LocalBeatPlayer';
import YouTubeBeatPlayer from './player/YouTubeBeatPlayer';

// Owns the A-B loop state for one media item and persists changes to SQLite.
// Keyed by media.id at the call site so the engine remounts on media switch.
export default function LoopPlayer({ media }: { media: Media }) {
  const [loopStart, setLoopStart] = useState<number | null>(media.loop_start_ms);
  const [loopEnd, setLoopEnd] = useState<number | null>(media.loop_end_ms);

  const onSetLoop = (s: number | null, e: number | null) => {
    let ns = s;
    let ne = e;
    if (ns != null && ne != null && ns > ne) {
      [ns, ne] = [ne, ns];
    }
    setLoopStart(ns);
    setLoopEnd(ne);
    updateMediaLoop(media.id, ns, ne).catch((err) => console.error(err));
  };

  if (media.type === 'youtube') {
    const videoId = getYoutubeId(media.source);
    if (!videoId) {
      return <Text style={styles.err}>Invalid YouTube link.</Text>;
    }
    return (
      <YouTubeBeatPlayer
        videoId={videoId}
        loopStartMs={loopStart}
        loopEndMs={loopEnd}
        onSetLoop={onSetLoop}
      />
    );
  }

  return (
    <LocalBeatPlayer
      source={media.source}
      loopStartMs={loopStart}
      loopEndMs={loopEnd}
      onSetLoop={onSetLoop}
    />
  );
}

const styles = StyleSheet.create({
  err: { color: theme.danger, fontSize: 13, paddingVertical: 8 },
});
