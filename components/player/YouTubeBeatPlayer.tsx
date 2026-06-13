import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import YoutubePlayer, {
  PLAYER_STATES,
  YoutubeIframeRef,
} from 'react-native-youtube-iframe';
import { useInterval } from '../../lib/useInterval';
import { theme } from '../../lib/theme';
import ABLoopBar from '../ABLoopBar';

type Props = {
  videoId: string;
  loopStartMs: number | null;
  loopEndMs: number | null;
  onSetLoop: (startMs: number | null, endMs: number | null) => void;
};

export default function YouTubeBeatPlayer({
  videoId,
  loopStartMs,
  loopEndMs,
  onSetLoop,
}: Props) {
  const ref = useRef<YoutubeIframeRef>(null);
  const [playing, setPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);

  const hasAB = loopStartMs != null && loopEndMs != null;

  const onReady = useCallback(() => {
    ref.current?.getDuration().then((d) => setDurationMs(d * 1000));
  }, []);

  const onChangeState = useCallback(
    (state: PLAYER_STATES) => {
      if (state === PLAYER_STATES.PLAYING) setPlaying(true);
      else if (state === PLAYER_STATES.PAUSED) setPlaying(false);
      else if (state === PLAYER_STATES.ENDED) {
        // Loop the whole track (or back to A) when it finishes.
        ref.current?.seekTo((loopStartMs ?? 0) / 1000, true);
        setPlaying(true);
      }
    },
    [loopStartMs],
  );

  // Poll the playhead to update the bar and enforce the A-B loop.
  useInterval(
    () => {
      const r = ref.current;
      if (!r) return;
      r.getCurrentTime().then((t) => {
        const posMs = t * 1000;
        setPositionMs(posMs);
        if (loopStartMs != null && loopEndMs != null && posMs >= loopEndMs) {
          r.seekTo(loopStartMs / 1000, true);
        }
      });
    },
    playing ? 250 : null,
  );

  const onPlayPause = () => setPlaying((p) => !p);
  const onSeek = (ms: number) => {
    ref.current?.seekTo(ms / 1000, true);
    setPositionMs(ms);
  };
  const onSetA = () => onSetLoop(positionMs, loopEndMs ?? durationMs);
  const onSetB = () => onSetLoop(loopStartMs ?? 0, positionMs);
  const onClearLoop = () => onSetLoop(null, null);

  return (
    <View>
      <View style={styles.video}>
        <YoutubePlayer
          ref={ref}
          height={200}
          play={playing}
          videoId={videoId}
          onReady={onReady}
          onChangeState={onChangeState}
          initialPlayerParams={{ loop: !hasAB, controls: false, rel: false }}
          webViewProps={{ allowsInlineMediaPlayback: true }}
        />
      </View>
      <ABLoopBar
        positionMs={positionMs}
        durationMs={durationMs}
        loopStartMs={loopStartMs}
        loopEndMs={loopEndMs}
        playing={playing}
        onPlayPause={onPlayPause}
        onSeek={onSeek}
        onSetA={onSetA}
        onSetB={onSetB}
        onClearLoop={onClearLoop}
      />
      <Text style={styles.hint}>Auto loop-detect is local-audio only.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  video: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 6,
  },
  hint: { color: theme.textDim, fontSize: 11, marginTop: 6 },
});
