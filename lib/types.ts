export type MediaType = 'youtube' | 'local';

export interface Song {
  id: number;
  title: string;
  lyrics: string;
  created_at: number;
  updated_at: number;
}

export interface Media {
  id: number;
  song_id: number;
  type: MediaType;
  /** YouTube URL (or bare 11-char id) for `youtube`, local file uri for `local`. */
  source: string;
  label: string;
  /** A-B loop start in ms. null (with loop_end_ms null) means full-track loop. */
  loop_start_ms: number | null;
  loop_end_ms: number | null;
  /** 0/1 — which media plays for this song. Exactly one active per song. */
  is_active: number;
}
