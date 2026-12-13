import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildListenQueue,
  isListenSupported,
  listenBcp47,
  LISTEN_RATES,
  pickListenVoice,
  type ListenLang,
} from "@/lib/serial-listen";

type Status = "idle" | "playing" | "paused";

const LABELS = {
  zh: { listen: "聽書", pause: "暫停", resume: "繼續", stop: "停止", speed: "語速", group: "聽書控制" },
  en: { listen: "Listen", pause: "Pause", resume: "Resume", stop: "Stop", speed: "Speed", group: "Listen controls" },
} as const;

/**
 * Read-aloud paragraphs are taken from the live DOM at play time, so paid chapters that render
 * after unlock, free 3-paragraph previews and future chapters all work with no per-chapter wiring.
 * Only <p> inside the prose containers count: figures/captions/alt text, nav and paywall UI do not.
 */
function collectParagraphs(articleSelector: string, lang: ListenLang): HTMLElement[] {
  const article = document.querySelector(articleSelector);
  if (!article) return [];
  const nodes = Array.from(article.querySelectorAll<HTMLElement>("[data-serial-prose-lang] p, [data-serial-preview] p"));
  return nodes.filter((p) => {
    if (p.closest("figure, figcaption, [data-serial-paywall], [data-serial-listen-skip]")) return false;
    const owner = p.closest("[lang]");
    const tag = (owner?.getAttribute("lang") ?? "").toLowerCase();
    return lang === "en" ? tag.startsWith("en") : tag.startsWith("zh") || tag === "";
  });
}

export function SerialListenPlayer({ lang, resetKey, audioSlug }: { lang: ListenLang; resetKey: string; audioSlug?: string }) {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [rate, setRate] = useState<number>(1);
  const labels = LABELS[lang];
  // MP3 fallback (in-app browsers / phones without voices). Only ever requested for FREE chapters:
  // the caller passes audioSlug only when chapter.free, so paid chapters never reference public audio.
  const audioSrc = audioSlug ? `/audio/${audioSlug}-${lang}.mp3` : "";
  const [audioReady, setAudioReady] = useState(false);
  useEffect(() => {
    setAudioReady(false);
    if (!audioSrc) return;
    let alive = true;
    fetch(audioSrc, { method: "HEAD" })
      .then((res) => {
        if (alive && res.ok && (res.headers.get("content-type") ?? "").toLowerCase().startsWith("audio/")) setAudioReady(true);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [audioSrc]);

  const runRef = useRef(0);
  const rateRef = useRef(1);
  const stateRef = useRef<{ els: HTMLElement[]; queue: ReturnType<typeof buildListenQueue>; p: number; c: number }>({
    els: [],
    queue: [],
    p: 0,
    c: 0,
  });
  const markedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setSupported(isListenSupported(window as never));
  }, []);

  const mark = useCallback((el: HTMLElement | null) => {
    if (markedRef.current && markedRef.current !== el) markedRef.current.removeAttribute("data-listening");
    markedRef.current = el;
    if (!el) return;
    el.setAttribute("data-listening", "true");
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, []);

  const halt = useCallback(
    (next: Status) => {
      runRef.current += 1; // invalidates any pending onend/onerror
      try {
        window.speechSynthesis?.cancel();
      } catch {
        /* ignore */
      }
      if (next === "idle") {
        mark(null);
        stateRef.current = { els: [], queue: [], p: 0, c: 0 };
      }
      setStatus(next);
    },
    [mark],
  );

  const speakCurrent = useCallback(() => {
    const synth = window.speechSynthesis;
    const st = stateRef.current;
    const run = ++runRef.current;
    const entry = st.queue[st.p];
    if (!entry) {
      halt("idle");
      return;
    }
    const text = entry.chunks[st.c];
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = listenBcp47(lang);
    const voice = pickListenVoice(synth.getVoices(), lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.rate = rateRef.current;
    mark(st.els[entry.index] ?? null);
    const advance = () => {
      if (runRef.current !== run) return;
      st.c += 1;
      if (st.c >= entry.chunks.length) {
        st.p += 1;
        st.c = 0;
      }
      if (st.p >= st.queue.length) halt("idle");
      else speakCurrent();
    };
    utterance.onend = advance;
    utterance.onerror = (event) => {
      if (runRef.current !== run) return;
      const reason = (event as SpeechSynthesisErrorEvent).error;
      if (reason === "canceled" || reason === "interrupted") return;
      advance();
    };
    synth.speak(utterance);
  }, [halt, lang, mark]);

  const start = useCallback(() => {
    const els = collectParagraphs("article[data-novel-vol1-chapter]", lang);
    const queue = buildListenQueue(els.map((el) => el.textContent ?? ""));
    if (!queue.length) return;
    window.speechSynthesis.cancel();
    stateRef.current = { els, queue, p: 0, c: 0 };
    setStatus("playing");
    speakCurrent();
  }, [lang, speakCurrent]);

  // Pause = cancel + remember the chunk (the native pause()/resume() is unreliable on iOS and Android).
  const pause = useCallback(() => {
    runRef.current += 1;
    window.speechSynthesis.cancel();
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    setStatus("playing");
    speakCurrent();
  }, [speakCurrent]);

  const changeRate = useCallback(
    (value: number) => {
      rateRef.current = value;
      setRate(value);
      if (status === "playing") speakCurrent(); // restart the current chunk at the new speed
    },
    [speakCurrent, status],
  );

  // Stop on chapter/language change, unmount, and page hide (navigation away).
  useEffect(() => {
    const onHide = () => {
      runRef.current += 1;
      try {
        window.speechSynthesis?.cancel();
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onHide);
      onHide();
      markedRef.current?.removeAttribute("data-listening");
      markedRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (stateRef.current.queue.length) halt("idle");
  }, [resetKey, halt]);

  if (!supported && !audioReady) return null;

  return (
    <div className="serial-listen" role="group" aria-label={labels.group} data-serial-listen data-listen-status={status} data-serial-listen-skip>
      {supported && status === "idle" ? (
        <button type="button" className="serial-listen-btn is-primary" onClick={start} data-serial-listen-play>
          <span aria-hidden="true">▶</span> {labels.listen}
        </button>
      ) : supported ? (
        <>
          <button type="button" className="serial-listen-btn is-primary" onClick={status === "playing" ? pause : resume} data-serial-listen-toggle>
            <span aria-hidden="true">{status === "playing" ? "❚❚" : "▶"}</span> {status === "playing" ? labels.pause : labels.resume}
          </button>
          <button type="button" className="serial-listen-btn" onClick={() => halt("idle")} data-serial-listen-stop>
            <span aria-hidden="true">■</span> {labels.stop}
          </button>
        </>
      ) : null}
      {supported ? <label className="serial-listen-speed">
        <span>{labels.speed}</span>
        <select value={rate} onChange={(event) => changeRate(Number(event.target.value))} data-serial-listen-rate>
          {LISTEN_RATES.map((value) => (
            <option key={value} value={value}>
              {value}x
            </option>
          ))}
        </select>
      </label> : null}
      {audioReady ? (
        <audio className="serial-listen-audio" controls preload="none" src={audioSrc} data-serial-listen-audio aria-label={labels.group} onPlay={() => halt("idle")} />
      ) : null}
    </div>
  );
}
