import { useCallback, useEffect, useRef, useState } from "react";
import { loadOwnerMusic, type OwnerMusicTrack } from "@/lib/owner-music-client";
import { useI18n } from "@/lib/i18n";
import { MusicIcon } from "@/components/music-icons";
import { musicDisplayName } from "@/lib/music-display-name";
import { fadeOutQuietAudioForLeave, prepareQuietAudio, restoreQuietAudioAfterLeave, setQuietAudioVolume } from "@/lib/quiet-audio";

const STORAGE_KEY = "zhaowu.backgroundMusic.v3";
const LEGACY_STORAGE_KEY = "zhaowu.backgroundMusic.v1";
const LOOP_STORAGE_KEY = `${STORAGE_KEY}.loop`;
const SHUFFLE_STORAGE_KEY = `${STORAGE_KEY}.shuffle`;
const TRACK_STORAGE_KEY = `${STORAGE_KEY}.track`;
const DEFAULT_VOLUME = 0.05;
// Previous default (16%). The player wrote it to localStorage on every mount,
// so a stored 0.16 means "never changed by the visitor" and follows the new default.
const LEGACY_DEFAULT_VOLUME = 0.16;
// Stored levels above this came from the old loud defaults/slider era;
// reset them once so the music does not come back loud (2026-12-24).
const VOLUME_FADE_IN_MS = 900;
const VOLUME_STORAGE_KEY = `${STORAGE_KEY}.volume`;
const MUTE_STORAGE_KEY = `${STORAGE_KEY}.muted`;
const MUSIC_STREAM_URL = "/api/owner-music?stream=1";

// Ramp volume up smoothly instead of jumping straight to DEFAULT_VOLUME the
// instant playback starts — a hard jump to full volume is what makes the
// first note feel like a jump-scare. Stops early if playback is paused
// (e.g. the visitor paused mid-fade), so it never fights the user.
function applyLevel(audio: HTMLAudioElement, target: number) {
  const level = Math.max(0, Math.min(1, target));
  if (!setQuietAudioVolume(audio, level)) {
    try { audio.volume = level; } catch {}
  }
}

function readStoredVolume() {
  if (typeof window === "undefined") return DEFAULT_VOLUME;
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    const value = raw == null ? DEFAULT_VOLUME : Number(raw);
    if (!Number.isFinite(value)) return DEFAULT_VOLUME;
    if (Math.abs(value - LEGACY_DEFAULT_VOLUME) < 0.0001) return DEFAULT_VOLUME;
    if (value > 0.1) return DEFAULT_VOLUME;
    return Math.max(0, Math.min(1, value));
  } catch {
    return DEFAULT_VOLUME;
  }
}

function fadeVolumeTo(audio: HTMLAudioElement, target: number, durationMs = VOLUME_FADE_IN_MS) {
  prepareQuietAudio(audio, 0);
  const start = 0;
  const delta = target - start;
  if (Math.abs(delta) < 0.001) {
    applyLevel(audio, target);
    return;
  }
  const startTime = performance.now();
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (!audio.paused) applyLevel(audio, target);
  };
  const step = (now: number) => {
    if (audio.paused) {
      settled = true;
      return;
    }
    const progress = Math.min(1, (now - startTime) / durationMs);
    applyLevel(audio, start + delta * progress);
    if (progress < 1) requestAnimationFrame(step);
    else settled = true;
  };
  requestAnimationFrame(step);
  window.setTimeout(finish, durationMs + 120);
}

function readInitialPreference() {
  if (typeof window === "undefined") return true;
  try {
    const current = window.localStorage.getItem(STORAGE_KEY);
    if (current === "off") return false;
    if (current === "on") return true;
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    return legacy !== "off";
  } catch {
    return true;
  }
}

function readBooleanPreference(key: string, fallback: boolean) {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    if (value === "on") return true;
    if (value === "off") return false;
  } catch {}
  return fallback;
}

function buildPlaybackOrder(tracks: OwnerMusicTrack[], currentId: string | null, shuffle: boolean) {
  const ids = tracks.map((track) => track.id);
  if (!shuffle || ids.length < 2) return ids;
  const current = currentId && ids.includes(currentId) ? currentId : ids[0];
  const rest = ids.filter((id) => id !== current);
  for (let index = rest.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [rest[index], rest[swap]] = [rest[swap], rest[index]];
  }
  return current ? [current, ...rest] : rest;
}

export function BackgroundMusic({ visible = false }: { visible?: boolean } = {}) {
  const { locale } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockStartedRef = useRef(false);
  const resumeOnVisibleRef = useRef(false);
  const previewOwnsAudioRef = useRef(false);
  const resumeAfterPreviewRef = useRef(false);
  const currentIdRef = useRef<string | null>(null);
  const shuffleRef = useRef(readBooleanPreference(SHUFFLE_STORAGE_KEY, false));

  const [enabled, setEnabled] = useState(readInitialPreference);
  const [requested, setRequested] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [tracks, setTracks] = useState<OwnerMusicTrack[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [playOrder, setPlayOrder] = useState<string[]>([]);
  const [loopEnabled, setLoopEnabled] = useState(() => readBooleanPreference(LOOP_STORAGE_KEY, true));
  const [shuffleEnabled, setShuffleEnabled] = useState(() => readBooleanPreference(SHUFFLE_STORAGE_KEY, false));
  const [level, setLevel] = useState(readStoredVolume);
  const [muted, setMuted] = useState(() => readBooleanPreference(MUTE_STORAGE_KEY, false));
  const levelRef = useRef(level);
  const mutedRef = useRef(muted);

  const currentTrack = tracks.find((item) => item.id === currentId) ?? null;
  const primarySrc = currentTrack?.url || MUSIC_STREAM_URL;
  const primaryType = currentTrack?.contentType || "audio/mpeg";

  useEffect(() => {
    const empty = hasLoaded && !loading && tracks.length === 0;
    window.dispatchEvent(new CustomEvent("zhaowu-music-status", {
      detail: {
        playing,
        loading,
        empty,
        trackCount: tracks.length,
        trackId: currentTrack?.id ?? null,
        trackName: currentTrack ? musicDisplayName(currentTrack.name, locale).primary : null,
        loopEnabled,
        shuffleEnabled,
      },
    }));
  }, [playing, loading, hasLoaded, tracks.length, currentTrack?.id, currentTrack?.name, locale, loopEnabled, shuffleEnabled]);

  const syncAudioSource = useCallback((track: OwnerMusicTrack | null) => {
    const audio = audioRef.current;
    if (!audio) return;
    const source = track?.url || MUSIC_STREAM_URL;
    if (audio.getAttribute("src") !== source) {
      audio.src = source;
      audio.load();
    }
    // Start silent; playAudio() below fades it up once playback actually begins,
    // so switching or selecting a track never leaves it sitting at full volume.
    audio.volume = 0;
  }, []);

  useEffect(() => { levelRef.current = level; }, [level]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => {
    try { window.localStorage.setItem(VOLUME_STORAGE_KEY, String(level)); } catch {}
  }, [level]);
  useEffect(() => {
    try { window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? "on" : "off"); } catch {}
  }, [muted]);

  const audibleLevel = () => (mutedRef.current ? 0 : levelRef.current);

  const playAudio = useCallback((audio: HTMLAudioElement) => {
    try { prepareQuietAudio(audio, 0); } catch {}
    return audio.play().then(() => {
      fadeVolumeTo(audio, audibleLevel());
    });
  }, []);

  const refreshAsset = useCallback(async (preferActive = false) => {
    setLoading(true);
    try {
      const next = await loadOwnerMusic().catch(() => null);
      const list = next?.tracks ?? [];
      const activeId = next?.active?.id ?? list.find((item) => item.enabled)?.id ?? list[0]?.id ?? null;
      const existingId = currentIdRef.current;
      const selectedId = !preferActive && existingId && list.some((item) => item.id === existingId)
        ? existingId
        : activeId;
      const selected = list.find((item) => item.id === selectedId) ?? null;
      setTracks(list);
      setCurrentId(selectedId);
      currentIdRef.current = selectedId;
      setPlayOrder(buildPlaybackOrder(list, selectedId, shuffleRef.current));
      if (selectedId) {
        try { window.localStorage.setItem(TRACK_STORAGE_KEY, selectedId); } catch {}
      }
      return { tracks: list, selected };
    } finally {
      setHasLoaded(true);
      setLoading(false);
    }
  }, []);

  // Listing is a read-only fetch: show tracks on opening the visitor's music panel
  // without starting audio or requiring a play gesture.
  useEffect(() => {
    if (!visible && !requested) return;
    void refreshAsset();
  }, [visible, requested, refreshAsset]);

  useEffect(() => {
    const onChange = () => {
      const audio = audioRef.current;
      const resume = Boolean(audio && enabled && requested && !audio.paused);
      setPlaying(false);
      void refreshAsset(true).then(({ selected }) => {
        if (!audio) return;
        syncAudioSource(selected);
        if (resume) {
          unlockStartedRef.current = true;
          void playAudio(audio).catch(() => {
            unlockStartedRef.current = false;
            setPlaying(false);
          });
        }
      });
    };
    window.addEventListener("zhaowu-music-change", onChange);
    return () => window.removeEventListener("zhaowu-music-change", onChange);
  }, [enabled, requested, refreshAsset, syncAudioSource, playAudio]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch {}
    const audio = audioRef.current;
    if (!audio) return;
    if (!enabled) {
      audio.pause();
      setPlaying(false);
    }
  }, [enabled]);

  useEffect(() => {
    try { window.localStorage.setItem(LOOP_STORAGE_KEY, loopEnabled ? "on" : "off"); } catch {}
  }, [loopEnabled]);

  useEffect(() => {
    shuffleRef.current = shuffleEnabled;
    try { window.localStorage.setItem(SHUFFLE_STORAGE_KEY, shuffleEnabled ? "on" : "off"); } catch {}
  }, [shuffleEnabled]);

  // Stop playback the moment the tab/app goes into the background (switching
  // apps, locking the phone, moving to another tab) so the music doesn't keep
  // playing where the visitor can no longer see or control it. Resume with a
  // fade-in when they come back, but only if it was this player that paused it.
  useEffect(() => {
    const onVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) {
        if (!audio.paused) {
          resumeOnVisibleRef.current = true;
          fadeOutQuietAudioForLeave(30);
          window.setTimeout(() => { if (document.hidden) audio.pause(); }, 40);
        }
      } else if (resumeOnVisibleRef.current || resumeAfterPreviewRef.current) {
        const shouldResume = resumeOnVisibleRef.current || resumeAfterPreviewRef.current;
        resumeOnVisibleRef.current = false;
        if (shouldResume && enabled && requested && !previewOwnsAudioRef.current) {
          resumeAfterPreviewRef.current = false;
          unlockStartedRef.current = true;
          void playAudio(audio).catch(() => {
            unlockStartedRef.current = false;
            setPlaying(false);
          });
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [enabled, requested, playAudio]);

  // Page switches through plain <a href> links unload the document while the
  // music is still playing; ramp the output to silence first so the teardown
  // cannot cut a non-zero waveform (heard as a click/"beep"). Restore the level
  // if the page is revived from the back/forward cache.
  useEffect(() => {
    const onLeave = () => fadeOutQuietAudioForLeave();
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) restoreQuietAudioAfterLeave();
    };
    // Start the fade at the click itself for links that leave the document
    // (plain <a>, new path), so it has finished before the unload begins.
    // Router <Link> clicks are client-side: if the document is still here
    // shortly afterwards, bring the level back smoothly.
    let restoreTimer: number | null = null;
    let spaRestoreTimer: number | null = null;
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;
      let url: URL;
      try { url = new URL(anchor.href, window.location.href); } catch { return; }
      if (url.pathname === window.location.pathname && url.search === window.location.search && url.origin === window.location.origin) return;
      const audio = audioRef.current;
      if (!audio || audio.paused) return;
      if (url.origin !== window.location.origin) return;
      // Bubble phase: React/TanStack <Link> handlers run before this and
      // preventDefault() for client-side navigation. Those hops keep this
      // document (and playback position) alive, so never intercept them;
      // just dip and restore the level around the route change.
      if (event.defaultPrevented) {
        fadeOutQuietAudioForLeave(120);
        if (spaRestoreTimer !== null) window.clearTimeout(spaRestoreTimer);
        spaRestoreTimer = window.setTimeout(() => {
          spaRestoreTimer = null;
          restoreQuietAudioAfterLeave();
        }, 260);
        return;
      }
      // Plain <a> = true document unload: hold navigation until the gain
      // ramp has fully reached silence, otherwise teardown cuts a non-zero
      // waveform and clicks ("滋").
      event.preventDefault();
      fadeOutQuietAudioForLeave(180);
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      restoreTimer = window.setTimeout(() => {
        restoreTimer = null;
        window.location.assign(url.href);
      }, 200);
    };
    document.addEventListener("click", onClick);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("beforeunload", onLeave);
    window.addEventListener("pageshow", onShow);
    return () => {
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      if (spaRestoreTimer !== null) window.clearTimeout(spaRestoreTimer);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("beforeunload", onLeave);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // iPhone/iPad Safari still needs the first play() call inside a user gesture.
  // Keep the previous gesture-unlock behavior, then expose explicit transport
  // controls for pause/play and playlist navigation.
  useEffect(() => {
    if (!enabled || requested) return;

    const unlock = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("[data-background-music-control], [data-background-music-player]")) return;
      if (unlockStartedRef.current) return;
      const audio = audioRef.current;
      if (!audio) return;
      unlockStartedRef.current = true;
      setRequested(true);
      setPlaying(false);
      syncAudioSource(currentTrack);
      void playAudio(audio).catch(() => {
        unlockStartedRef.current = false;
        setPlaying(false);
      });
    };

    const opts: AddEventListenerOptions = { once: true, passive: true };
    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("touchend", unlock, opts);
    window.addEventListener("keydown", unlock, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchend", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [enabled, requested, currentTrack, syncAudioSource, playAudio]);

  const startPlayback = (track: OwnerMusicTrack | null = currentTrack) => {
    if (previewOwnsAudioRef.current) return;
    const audio = audioRef.current;
    if (!audio) return;
    setEnabled(true);
    setRequested(true);
    setPlaying(false);
    unlockStartedRef.current = true;
    syncAudioSource(track);
    void playAudio(audio).catch(() => {
      unlockStartedRef.current = false;
      setPlaying(false);
    });
    if (!tracks.length) void refreshAsset();
  };

  const pausePlayback = () => {
    const audio = audioRef.current;
    audio?.pause();
    setEnabled(false);
    setRequested(false);
    unlockStartedRef.current = false;
    resumeAfterPreviewRef.current = false;
    setPlaying(false);
  };

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (playing || Boolean(audio && !audio.paused)) {
      pausePlayback();
      return;
    }
    startPlayback();
  };

  const selectTrack = (track: OwnerMusicTrack, shouldPlay: boolean) => {
    const audio = audioRef.current;
    setCurrentId(track.id);
    currentIdRef.current = track.id;
    try { window.localStorage.setItem(TRACK_STORAGE_KEY, track.id); } catch {}
    syncAudioSource(track);
    if (shouldPlay) {
      setEnabled(true);
      setRequested(true);
      unlockStartedRef.current = true;
      setPlaying(false);
      if (audio) {
        void playAudio(audio).catch(() => {
          unlockStartedRef.current = false;
          setPlaying(false);
        });
      }
    } else {
      setPlaying(false);
    }
  };

  const moveTrack = async (direction: -1 | 1, fromEnded = false) => {
    let list = tracks;
    let order = playOrder;
    let selectedId = currentId;
    if (!list.length) {
      const loaded = await refreshAsset();
      list = loaded.tracks;
      selectedId = loaded.selected?.id ?? null;
      order = buildPlaybackOrder(list, selectedId, shuffleRef.current);
    }
    if (!list.length) return;
    if (list.length === 1) {
      const only = list[0];
      if (fromEnded && !loopEnabled) {
        setEnabled(false);
        setRequested(false);
        setPlaying(false);
        return;
      }
      const shouldPlay = fromEnded || Boolean(audioRef.current && !audioRef.current.paused);
      selectTrack(only, shouldPlay);
      return;
    }
    if (!order.length || order.some((id) => !list.some((item) => item.id === id))) {
      order = buildPlaybackOrder(list, selectedId, shuffleRef.current);
      setPlayOrder(order);
    }
    let index = order.indexOf(selectedId ?? "");
    if (index < 0) index = 0;
    let nextIndex = index + direction;
    const passedBoundary = nextIndex < 0 || nextIndex >= order.length;
    if (passedBoundary) {
      if (fromEnded && !loopEnabled) {
        setEnabled(false);
        setRequested(false);
        unlockStartedRef.current = false;
        setPlaying(false);
        return;
      }
      if (loopEnabled) nextIndex = nextIndex < 0 ? order.length - 1 : 0;
      else nextIndex = Math.max(0, Math.min(order.length - 1, nextIndex));
    }
    const targetId = order[nextIndex];
    const target = list.find((item) => item.id === targetId);
    if (!target) return;
    const shouldPlay = fromEnded || Boolean(audioRef.current && !audioRef.current.paused);
    selectTrack(target, shouldPlay);
  };

  const toggleLoop = () => setLoopEnabled((value) => !value);

  const setAudibleLevel = (next: number, nextMuted = false) => {
    const value = Math.max(0, Math.min(1, next));
    setLevel(value);
    setMuted(nextMuted);
    levelRef.current = value;
    mutedRef.current = nextMuted;
    const audio = audioRef.current;
    if (audio && !audio.paused) applyLevel(audio, nextMuted ? 0 : value);
  };

  const toggleMute = () => setAudibleLevel(levelRef.current || DEFAULT_VOLUME, !mutedRef.current);

  const toggleShuffle = () => {
    const next = !shuffleEnabled;
    shuffleRef.current = next;
    setShuffleEnabled(next);
    if (tracks.length) {
      setPlayOrder(buildPlaybackOrder(tracks, currentId, next));
    } else {
      void refreshAsset();
    }
  };

  useEffect(() => {
    const onCommand = (event: Event) => {
      const command = (event as CustomEvent<{ command?: string }>).detail?.command;
      if (command === "pause") {
        const audio = audioRef.current;
        if (!audio) return;
        if (!audio.paused && enabled && requested) resumeAfterPreviewRef.current = true;
        previewOwnsAudioRef.current = true;
        audio.pause();
        setPlaying(false);
      } else if (command === "resume") {
        previewOwnsAudioRef.current = false;
        if (resumeAfterPreviewRef.current && enabled && requested && !document.hidden) {
          resumeAfterPreviewRef.current = false;
          const audio = audioRef.current;
          if (!audio) return;
          unlockStartedRef.current = true;
          void playAudio(audio).catch(() => {
            unlockStartedRef.current = false;
            setPlaying(false);
          });
        }
      } else if (command === "toggle") togglePlayback();
      else if (command === "next") void moveTrack(1);
      else if (command === "previous") void moveTrack(-1);
    };
    window.addEventListener("zhaowu-music-command", onCommand as EventListener);
    return () => window.removeEventListener("zhaowu-music-command", onCommand as EventListener);
  });

  const markPlaybackStarted = () => {
    const audio = audioRef.current;
    if (!audio || audio.paused || audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    setPlaying(true);
  };

  const markPlaybackUnavailable = () => setPlaying(false);

  const musicTitle = currentTrack ? musicDisplayName(currentTrack.name, locale).primary : (locale === "en" ? "Zhaowu background music" : locale === "zh-Hans" ? "昭梧背景音乐" : "昭梧背景音樂");
  const legacyPlayingStatus = locale === "en" ? "Music playing" : locale === "zh-Hans" ? "音乐播放中" : "音樂播放中";
  const copy = locale === "en"
    ? {
        playing: "Playing",
        paused: "Paused",
        loading: "Loading playlist…",
        previous: "Previous track",
        play: "Play",
        pause: "Pause",
        next: "Next track",
        loop: "Loop playlist",
        shuffle: "Shuffle",
        controls: "Music controls",
        volume: "Volume",
        mute: "Mute",
        unmute: "Unmute",
        close: "Close music controls",
        playlist: "Choose a track",
        empty: "No tracks available yet.",
        playlistHint: "Tap a title to play. The playlist loops by default.",
      }
    : locale === "zh-Hans"
      ? {
          playing: "播放中",
          paused: "已暂停",
          loading: "正在读取歌单…",
          previous: "上一首",
          play: "播放",
          pause: "暂停",
          next: "下一首",
          loop: "循环播放",
          shuffle: "随机播放",
          controls: "音乐控制",
          volume: "音量",
          mute: "静音",
          unmute: "取消静音",
          close: "收起音乐控制",
          playlist: "点选歌曲",
          empty: "目前没有可播放的曲目。",
          playlistHint: "点选曲名即可播放，默认整张列表循环。",
        }
      : {
          playing: "播放中",
          paused: "已暫停",
          loading: "正在讀取歌單…",
          previous: "上一首",
          play: "播放",
          pause: "暫停",
          next: "下一首",
          loop: "循環播放",
          shuffle: "隨機播放",
          controls: "音樂控制",
          volume: "音量",
          mute: "靜音",
          unmute: "取消靜音",
          close: "收起音樂控制",
          playlist: "選擇曲目",
          empty: "目前沒有可播放的曲目。",
          playlistHint: "點選曲名即可播放，預設整張清單循環。",
        };

  const transportButton = "inline-grid min-h-11 min-w-11 place-items-center rounded-full border border-line/80 bg-paper/75 text-base leading-none text-ink-soft transition hover:text-ink active:scale-[0.97]";
  const modeButton = (active: boolean) => `${transportButton} ${active ? "border-cinnabar bg-cinnabar/15 text-cinnabar ring-2 ring-cinnabar/25 shadow-sm" : "opacity-70"}`;
  const modeStatus = locale === "en"
    ? `${shuffleEnabled ? "Shuffle" : "In order"} · ${loopEnabled ? "Loop on" : "Stop at end"}`
    : locale === "zh-Hans"
      ? `${shuffleEnabled ? "随机" : "顺序"} · ${loopEnabled ? "循环已开" : "播完停止"}`
      : `${shuffleEnabled ? "隨機" : "順序"} · ${loopEnabled ? "循環已開" : "播完停止"}`;

  const volumePercent = Math.round((muted ? 0 : level) * 100);
  const volumeControl = (
    <div className="zhaowu-music-volume" data-music-volume>
      <button type="button" aria-label={muted ? copy.unmute : copy.mute} title={muted ? copy.unmute : copy.mute} aria-pressed={muted} onClick={toggleMute}>
        <MusicIcon name={muted ? "muted" : "volume"} />
      </button>
      <label>
        <span className="zw-music-volume-label">{copy.volume} <span aria-hidden="true">{volumePercent}%</span></span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={volumePercent}
          aria-label={copy.volume}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={volumePercent}
          aria-valuetext={`${volumePercent}%`}
          onChange={(event) => {
            const next = Number(event.target.value) / 100;
            setAudibleLevel(next, next === 0);
          }}
        />
      </label>
    </div>
  );

  const hideEmptyState = hasLoaded && !loading && !tracks.length;

  return (
    <section 
      className="zhaowu-dragon-music zw-music-floating-v2" 
      data-background-music-player 
      data-dragon-music-controls 
      aria-label={copy.controls} 
      hidden={hideEmptyState}
      style={{
        opacity: 'var(--zw-music-opacity, 0.72)',
        transition: 'opacity 0.24s ease, transform 0.24s ease',
      } as any}
      onPointerEnter={(e) => e.currentTarget.style.setProperty('--zw-music-opacity', '1')}
      onPointerLeave={(e) => e.currentTarget.style.setProperty('--zw-music-opacity', '0.72')}
      onClick={(e) => e.currentTarget.style.setProperty('--zw-music-opacity', '1')}
    >
      <audio
        ref={audioRef}
        playsInline
        data-music-loop={loopEnabled ? "playlist" : "off"}
        data-music-shuffle={shuffleEnabled ? "on" : "off"}
        preload="none"
        onPlaying={markPlaybackStarted}
        onTimeUpdate={markPlaybackStarted}
        onPause={markPlaybackUnavailable}
        onEnded={() => void moveTrack(1, true)}
        onWaiting={markPlaybackUnavailable}
        onStalled={markPlaybackUnavailable}
        onAbort={markPlaybackUnavailable}
        onEmptied={markPlaybackUnavailable}
        onError={markPlaybackUnavailable}
      >
        <source src={primarySrc} type={primaryType} />
      </audio>

      {hideEmptyState ? null : (
        <>
      <div className="zhaowu-dragon-music-meta">
        <div className="zhaowu-dragon-music-title">
          <span aria-hidden="true" className={`zhaowu-dragon-music-dot ${playing ? "is-playing" : ""}`} />
          <strong>{locale === "en" ? "Music" : locale === "zh-Hans" ? "背景音乐" : "背景音樂"}</strong>
          <span>{loading && !tracks.length ? copy.loading : playing ? copy.playing : copy.paused}</span>
        </div>
        <p data-music-track-title title={musicTitle}>{musicTitle}</p>
      </div>

      <div className="zhaowu-dragon-music-controls" role="group" aria-label={musicTitle} data-background-music-control>
        <button type="button" className={transportButton} aria-label={`${copy.previous}: ${musicTitle}`} title={copy.previous} onClick={() => void moveTrack(-1)}>
          <MusicIcon name="prev" />
        </button>
        <button type="button" data-background-music-control className={transportButton} data-music-playback aria-label={`${playing ? copy.pause : copy.play}: ${musicTitle}`} title={playing ? copy.pause : copy.play} aria-pressed={playing} onClick={togglePlayback}>
          <MusicIcon name={playing ? "pause" : "play"} />
        </button>
        <button type="button" className={transportButton} aria-label={`${copy.next}: ${musicTitle}`} title={copy.next} onClick={() => void moveTrack(1)}>
          <MusicIcon name="next" />
        </button>
        <button type="button" className={modeButton(loopEnabled)} data-active={loopEnabled ? "true" : "false"} aria-label={copy.loop} title={copy.loop} aria-pressed={loopEnabled} onClick={toggleLoop}>
          <MusicIcon name="loop" />
        </button>
        <button type="button" className={modeButton(shuffleEnabled)} data-active={shuffleEnabled ? "true" : "false"} aria-label={copy.shuffle} title={copy.shuffle} aria-pressed={shuffleEnabled} onClick={toggleShuffle}>
          <MusicIcon name="shuffle" />
        </button>
      </div>
      {volumeControl}
      <p data-music-mode-status className="mt-1 text-center text-[11px] font-semibold tracking-wide text-ink-mute">{modeStatus}</p>
      <div className="mt-3 border-t border-line/70 pt-3" data-public-music-playlist>
        <h3 className="font-display text-base text-ink">{copy.playlist} <span className="text-xs font-normal text-ink-mute">· {tracks.length}</span></h3>
        <p className="mt-1 text-xs leading-5 text-ink-mute">{copy.playlistHint}</p>
        {loading && !tracks.length ? <p role="status" className="mt-3 text-sm text-ink-mute">{copy.loading}</p> : null}
        <ol className="mt-3 max-h-72 list-none space-y-1 overflow-y-auto overscroll-contain pr-1" aria-label={copy.playlist}>
          {tracks.map((track, index) => {
            const title = musicDisplayName(track.name, locale);
            const selected = track.id === currentId;
            return <li key={track.id}>
              <button type="button" data-music-playlist-track={track.id}
                aria-current={selected ? "true" : undefined}
                aria-label={`${title.primary}${title.secondary ? ` · ${title.secondary}` : ""}`}
                onClick={() => { if (!previewOwnsAudioRef.current) selectTrack(track, true); }}
                className={`flex min-h-12 w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood ${selected ? "border-wood/50 bg-wood/10 text-ink" : "border-line/55 bg-paper/50 text-ink-soft hover:border-wood/40"}`}>
                <span className="w-7 shrink-0 text-center text-xs tabular-nums text-ink-mute">{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium leading-5 text-ink">{title.primary}</span>
                  {title.secondary ? <span className="block break-words text-xs leading-4 text-ink-mute">{title.secondary}</span> : null}
                </span>
                <span className="shrink-0 text-xs text-wood" aria-hidden="true"><MusicIcon name={selected && playing ? "pause" : "play"} size={16} /></span>
              </button>
            </li>;
          })}
        </ol>
      </div>
      <span className="sr-only" aria-live="polite">{playing ? legacyPlayingStatus : copy.paused}</span>
        </>
      )}
    </section>
  );
}
