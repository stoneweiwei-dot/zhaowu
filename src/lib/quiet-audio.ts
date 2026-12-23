/** Quiet gain also works on iOS, where media.volume alone is not reliable. */
export const QUIET_AUDIO_VOLUME = 0.05;
type AudioGraph = { source: MediaElementAudioSourceNode; gain: GainNode; connected: boolean };
let context: AudioContext | null = null;
const graphs = new WeakMap<HTMLMediaElement, AudioGraph>();
const tracked = new Set<HTMLMediaElement>();
// Level each element was playing at before a page-leave fade-out, so a
// back/forward-cache restore can bring it back.
const silencedAt = new WeakMap<HTMLMediaElement, number>();

export function setQuietAudioVolume(media: HTMLMediaElement, volume: number): boolean {
  const level = Math.max(0, Math.min(1, volume));
  const graph = graphs.get(media);
  if (graph?.connected) {
    // Cancel any scheduled leave/visibility ramp first: setting .value alone
    // does not remove automation events, so a ramp to 0 would keep overriding
    // the fade-in and leave playback silent after returning to the tab.
    silencedAt.delete(media);
    if (context) {
      const now = context.currentTime;
      try {
        graph.gain.gain.cancelScheduledValues(now);
        graph.gain.gain.setValueAtTime(level, now);
      } catch {}
    }
    graph.gain.gain.value = level;
    media.volume = 1;
    return true;
  }
  try { media.volume = level; } catch {}
  return false;
}

export function prepareQuietAudio(media: HTMLMediaElement, volume = QUIET_AUDIO_VOLUME): boolean {
  const level = Math.max(0, Math.min(1, volume));
  media.volume = level;
  if (typeof window === "undefined") return false;
  tracked.add(media);
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return false;
    context ??= new AudioContextClass();
    let graph = graphs.get(media);
    if (!graph) {
      const gain = context.createGain();
      // Set attenuation before connecting the media to the output.
      gain.gain.value = level;
      graph = { source: context.createMediaElementSource(media), gain, connected: false };
      graphs.set(media, graph);
    }
    tracked.add(media);
    silencedAt.delete(media);
    try {
      const now = context.currentTime;
      graph.gain.gain.cancelScheduledValues(now);
      graph.gain.gain.setValueAtTime(level, now);
    } catch {}
    graph.gain.gain.value = level;
    if (!graph.connected) {
      graph.source.connect(graph.gain);
      graph.gain.connect(context.destination);
      graph.connected = true;
    }
    media.volume = 1; // Apply attenuation exactly once through the gain node.
    if (context.state === "suspended") void context.resume().catch(() => {});
    return true;
  } catch {
    media.volume = level;
    return false;
  }
}

/**
 * Ramp every quiet-audio output down to silence before the document goes away.
 *
 * Root cause of the "beep" on page switch: most in-site links (journey nav,
 * dock, footer) are plain <a href>, so switching pages is a full document
 * unload. The browser then tears down a still-playing <audio> that is routed
 * through a Web Audio graph whose element volume is 1 (attenuation lives in the
 * gain node). Cutting a non-zero waveform to nothing in one sample is a step
 * discontinuity, heard as a click/pop. Ramping the gain to 0 first removes it.
 */
export function fadeOutQuietAudioForLeave(durationMs = 60) {
  for (const media of tracked) {
    const graph = graphs.get(media);
    try {
      if (graph?.connected && context) {
        const param = graph.gain.gain;
        const current = param.value;
        if (current <= 0) continue;
        silencedAt.set(media, current);
        const now = context.currentTime;
        param.cancelScheduledValues(now);
        param.setValueAtTime(current, now);
        param.linearRampToValueAtTime(0, now + durationMs / 1000);
      } else if (!media.paused && media.volume > 0) {
        silencedAt.set(media, media.volume);
        media.volume = 0;
      }
    } catch {}
  }
}

/** Undo fadeOutQuietAudioForLeave when the page comes back from the bfcache. */
export function restoreQuietAudioAfterLeave() {
  for (const media of tracked) {
    const previous = silencedAt.get(media);
    if (previous === undefined) continue;
    silencedAt.delete(media);
    const graph = graphs.get(media);
    try {
      if (graph?.connected && context) {
        const param = graph.gain.gain;
        const now = context.currentTime;
        param.cancelScheduledValues(now);
        param.setValueAtTime(0, now);
        param.linearRampToValueAtTime(previous, now + 0.2);
      } else {
        media.volume = previous;
      }
    } catch {}
  }
}

export function releaseQuietAudio(media: HTMLMediaElement) {
  const graph = graphs.get(media);
  if (!graph?.connected) return;
  graph.source.disconnect();
  graph.gain.disconnect();
  graph.connected = false;
}
