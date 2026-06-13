import { useRef } from 'react';
import {
  DimensionValue,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fmt } from '../lib/time';
import { theme } from '../lib/theme';

type Props = {
  positionMs: number;
  durationMs: number;
  loopStartMs: number | null;
  loopEndMs: number | null;
  playing: boolean;
  onPlayPause: () => void;
  onSeek: (ms: number) => void;
  onSetA: () => void;
  onSetB: () => void;
  onClearLoop: () => void;
};

export default function ABLoopBar({
  positionMs,
  durationMs,
  loopStartMs,
  loopEndMs,
  playing,
  onPlayPause,
  onSeek,
  onSetA,
  onSetB,
  onClearLoop,
}: Props) {
  const widthRef = useRef(1);
  const durRef = useRef(durationMs);
  durRef.current = durationMs;
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;

  const seekAt = (x: number) => {
    const frac = Math.max(0, Math.min(1, x / widthRef.current));
    onSeekRef.current(frac * durRef.current);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => seekAt(e.nativeEvent.locationX),
      onPanResponderMove: (e) => seekAt(e.nativeEvent.locationX),
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = Math.max(1, e.nativeEvent.layout.width);
  };

  const pct = (ms: number): DimensionValue => {
    const frac = durationMs > 0 ? Math.max(0, Math.min(1, ms / durationMs)) : 0;
    return `${frac * 100}%` as DimensionValue;
  };

  const hasAB = loopStartMs != null && loopEndMs != null;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable style={styles.playBtn} onPress={onPlayPause}>
          <Text style={styles.playIcon}>{playing ? '❚❚' : '▶'}</Text>
        </Pressable>

        <View style={styles.barArea}>
          <View style={styles.track} onLayout={onLayout} {...pan.panHandlers}>
            {/* A-B highlighted region */}
            {hasAB && (
              <View
                style={[
                  styles.region,
                  {
                    left: pct(loopStartMs!),
                    width: pct(loopEndMs! - loopStartMs!),
                  },
                ]}
              />
            )}
            {/* progress */}
            <View style={[styles.progress, { width: pct(positionMs) }]} />
            {/* A marker */}
            {loopStartMs != null && (
              <View style={[styles.marker, { left: pct(loopStartMs), backgroundColor: theme.accent }]} />
            )}
            {/* B marker */}
            {loopEndMs != null && (
              <View style={[styles.marker, { left: pct(loopEndMs), backgroundColor: theme.accent2 }]} />
            )}
            {/* playhead */}
            <View style={[styles.playhead, { left: pct(positionMs) }]} />
          </View>
          <View style={styles.times}>
            <Text style={styles.time}>{fmt(positionMs)}</Text>
            <Text style={styles.time}>{fmt(durationMs)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable style={[styles.abBtn, { borderColor: theme.accent }]} onPress={onSetA}>
          <Text style={[styles.abText, { color: theme.accent }]}>Set A</Text>
        </Pressable>
        <Pressable style={[styles.abBtn, { borderColor: theme.accent2 }]} onPress={onSetB}>
          <Text style={[styles.abText, { color: theme.accent2 }]}>Set B</Text>
        </Pressable>
        <Pressable
          style={[styles.abBtn, { borderColor: theme.border }]}
          onPress={onClearLoop}
        >
          <Text style={[styles.abText, { color: theme.textDim }]}>
            {hasAB ? 'Full loop' : '↻ Full'}
          </Text>
        </Pressable>
        <Text style={styles.loopLabel}>
          {hasAB
            ? `Loop ${fmt(loopStartMs!)}–${fmt(loopEndMs!)}`
            : 'Looping whole track'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  playBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playIcon: { color: '#fff', fontSize: 16, fontWeight: '700' },
  barArea: { flex: 1 },
  track: {
    height: 26,
    justifyContent: 'center',
  },
  region: {
    position: 'absolute',
    top: 9,
    height: 8,
    backgroundColor: 'rgba(124,92,255,0.25)',
    borderRadius: 4,
  },
  progress: {
    position: 'absolute',
    top: 11,
    height: 4,
    backgroundColor: theme.text,
    borderRadius: 2,
  },
  marker: {
    position: 'absolute',
    top: 4,
    width: 3,
    height: 18,
    borderRadius: 2,
    marginLeft: -1,
  },
  playhead: {
    position: 'absolute',
    top: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#fff',
    marginLeft: -6,
  },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  time: { color: theme.textDim, fontSize: 11 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  abBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  abText: { fontSize: 13, fontWeight: '700' },
  loopLabel: { color: theme.textDim, fontSize: 12, marginLeft: 'auto' },
});
