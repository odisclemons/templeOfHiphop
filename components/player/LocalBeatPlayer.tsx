import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useMemo } from 'react';
import { useInterval } from '../../lib/useInterval';
import ABLoopBar from '../ABLoopBar';

type Props = {
  source: string; // local file uri
  loopStartMs: number | null;
  loopEndMs: number | null;
  onSetLoop: (startMs: number | null, endMs: number | null) => void;
};

export default function LocalBeatPlayer({
  source,
  loopStartMs,
  loopEndMs,
  onSetLoop,
}: Props) {
  const audioSource = useMemo(() => ({ uri: source }), [source]);
  const player = useAudioPlayer(audioSource, { updateInterval: 150 });
  const status = useAudioPlayerStatus(player);

  const positionMs = (status.currentTime ?? 0) * 1000;
  const durationMs = (status.duration ?? 0) * 1000;
  const playing = status.playing;
  const hasAB = loopStartMs != null && loopEndMs != null;

  // Native full-track loop when there's no A-B selection; manual seek handles A-B.
  useEffect(() => {
    player.loop = !hasAB;
  }, [player, hasAB]);

  // Enforce the A-B loop by polling the live playhead.
  useInterval(
    () => {
      if (loopStartMs == null || loopEndMs == null) return;
      const posMs = player.currentTime * 1000;
      if (posMs >= loopEndMs || posMs < loopStartMs - 250) {
        player.seekTo(loopStartMs / 1000);
      }
    },
    playing && hasAB ? 100 : null,
  );

  const onPlayPause = () => {
    if (playing) player.pause();
    else player.play();
  };

  const onSeek = (ms: number) => player.seekTo(ms / 1000);
  const onSetA = () => onSetLoop(positionMs, loopEndMs ?? durationMs);
  const onSetB = () => onSetLoop(loopStartMs ?? 0, positionMs);
  const onClearLoop = () => onSetLoop(null, null);

  return (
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
  );
}
