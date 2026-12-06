import { useSyncExternalStore } from "react";
import { STOP } from "@/data";

/* ---------- tiny store helper ---------- */
function makeSignal() {
  const subs = new Set<() => void>();
  let version = 0;
  return {
    emit() {
      version++;
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    get version() {
      return version;
    },
  };
}

/* ---------- saved state ---------- */
export interface Entry {
  date: string;
  at: string;
  fw: string;
  topic: string;
  wpm?: number;
  flags: string[];
  fix: string;
}
export interface Saved {
  entries: Entry[];
  rung: number;
  reps: Record<string, boolean>;
  mine: string[];
  tr: boolean;
  prom: { pi: number; mode: "reveal" | "karaoke" | "flash"; wpm: number; own: string };
}
const KEY = "speakdaily.v1";
const defaults: Saved = {
  entries: [],
  rung: 0,
  reps: {},
  mine: [],
  tr: true,
  prom: { pi: 0, mode: "reveal", wpm: 140, own: "" },
};
function load(): Saved {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "null");
    if (j) {
      return { ...defaults, ...j, prom: { ...defaults.prom, ...(j.prom || {}) } };
    }
  } catch {
    /* storage unavailable */
  }
  return structuredClone(defaults);
}
const savedSig = makeSignal();
let saved = load();
export const store = {
  get: () => saved,
  set(patch: Partial<Saved>) {
    saved = { ...saved, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* storage unavailable */
    }
    savedSig.emit();
  },
};
export function useSaved() {
  return useSyncExternalStore(savedSig.subscribe, () => saved);
}

/* ---------- dates ---------- */
export const dkey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const today = () => dkey(new Date());
export function streak(entries: Entry[]) {
  const days = new Set(entries.map((e) => e.date));
  let n = 0;
  const d = new Date();
  if (!days.has(dkey(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (days.has(dkey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const fmt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s));

/* ---------- camera + mic ---------- */
type MediaState = "idle" | "pending" | "ok" | "none";
const mediaSig = makeSignal();
let stream: MediaStream | null = null;
let mediaState: MediaState = "idle";
let ac: AudioContext | null = null;
let analyser: AnalyserNode | null = null;

export const media = {
  get stream() {
    return stream;
  },
  async get() {
    if (stream) {
      return stream;
    }
    mediaState = "pending";
    mediaSig.emit();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        stream = null;
      }
    }
    mediaState = stream ? "ok" : "none";
    mediaSig.emit();
    return stream;
  },
  release() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    stream = null;
    analyser = null;
    mediaState = "idle";
    mediaSig.emit();
  },
  unlockAudio() {
    try {
      ac = ac || new AudioContext();
      void ac.resume();
    } catch {
      /* no audio */
    }
  },
  level() {
    if (!stream || !stream.getAudioTracks().length) {
      return 0;
    }
    try {
      ac = ac || new AudioContext();
      if (!analyser) {
        analyser = ac.createAnalyser();
        analyser.fftSize = 1024;
        ac.createMediaStreamSource(stream).connect(analyser);
      }
    } catch {
      return 0;
    }
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (const x of buf) {
      s += x * x;
    }
    const db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6);
    return Math.max(0, Math.min(100, ((db + 60) / 55) * 100));
  },
};
export function useMediaState() {
  return useSyncExternalStore(mediaSig.subscribe, () => mediaState);
}

export function beep(f = 880, d = 0.12) {
  try {
    ac = ac || new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.15, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + d);
  } catch {
    /* no audio */
  }
}

/* ---------- recorder ---------- */
let rec: MediaRecorder | null = null;
let chunks: Blob[] = [];
let clipURL: string | null = null;
const clipSig = makeSignal();
export const recorder = {
  get state() {
    return rec ? rec.state : "inactive";
  },
  get clip() {
    return clipURL;
  },
  start(onStop: () => void) {
    if (!stream) {
      return false;
    }
    chunks = [];
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(stream);
    } catch {
      rec = null;
      return false;
    }
    rec = r;
    r.ondataavailable = (e) => {
      if (e.data.size) {
        chunks.push(e.data);
      }
    };
    r.onstop = () => {
      if (clipURL) {
        URL.revokeObjectURL(clipURL);
      }
      clipURL = URL.createObjectURL(new Blob(chunks, { type: r.mimeType || "video/webm" }));
      clipSig.emit();
      onStop();
    };
    r.start(250);
    return true;
  },
  pause() {
    if (rec && rec.state === "recording") {
      rec.pause();
    }
  },
  resume() {
    if (rec && rec.state === "paused") {
      rec.resume();
    }
  },
  stop() {
    if (rec && rec.state !== "inactive") {
      rec.stop();
      return true;
    }
    return false;
  },
  discard() {
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
  },
  clear() {
    if (clipURL) {
      URL.revokeObjectURL(clipURL);
    }
    clipURL = null;
    clipSig.emit();
  },
};
export function useClip() {
  return useSyncExternalStore(clipSig.subscribe, () => clipURL);
}

/* ---------- live transcript (Web Speech API) ---------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const speechSupported = !!SR;
const trSig = makeSignal();
const tr = { r: null as unknown, base: "", final: "", interim: "" };
let trSnapshot = "";
function trCompute() {
  trSnapshot = `${tr.base} ${tr.final} ${tr.interim}`.replace(/\s+/g, " ").trim();
  trSig.emit();
}
export const transcript = {
  enabled: () => speechSupported && store.get().tr,
  text: () => trSnapshot,
  start() {
    tr.base = "";
    tr.final = "";
    tr.interim = "";
    trCompute();
    if (!transcript.enabled()) {
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let r: any;
    try {
      r = new SR();
    } catch {
      return;
    }
    r.continuous = true;
    r.interimResults = true;
    r.lang = /^en/.test(navigator.language) ? navigator.language : "en-US";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      let f = "";
      let i = "";
      for (const x of e.results) {
        if (x.isFinal) {
          f += x[0].transcript + " ";
        } else {
          i += x[0].transcript;
        }
      }
      tr.final = f;
      tr.interim = i;
      trCompute();
    };
    r.onend = () => {
      tr.base += " " + tr.final;
      tr.final = "";
      tr.interim = "";
      trCompute();
      if (tr.r === r) {
        try {
          r.start();
        } catch {
          /* already started */
        }
      }
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        tr.r = null;
      }
    };
    tr.r = r;
    try {
      r.start();
    } catch {
      tr.r = null;
    }
  },
  stop() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = tr.r as any;
    tr.r = null;
    if (r) {
      try {
        r.stop();
      } catch {
        /* not running */
      }
    }
  },
};
export function useTranscript() {
  return useSyncExternalStore(trSig.subscribe, () => trSnapshot);
}
export function speechStats(text: string, secs: number) {
  const w = text.toLowerCase().match(/[a-z0-9']+/g) || [];
  const wpm = secs > 5 && w.length ? Math.round((w.length * 60) / secs) : 0;
  const cnt: Record<string, number> = {};
  for (const x of w) {
    if (x.length > 2 && !STOP.has(x)) {
      cnt[x] = (cnt[x] || 0) + 1;
    }
  }
  const top = Object.entries(cnt)
    .filter((x) => x[1] > 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const fillers = (text.toLowerCase().match(/\b(um+|uh+|basically|actually|literally|you know|kind of|sort of)\b/g) || []).length;
  return { words: w.length, wpm, top, fillers };
}

/* ---------- teleprompter timeline ---------- */
export interface Timeline {
  W: { w: string; s: number; e: number }[];
  F: { txt: string; s: number; m: number; e: number }[];
  total: number;
}
export function buildTimeline(text: string, wpm: number, mode: string): Timeline {
  const words = text.trim().split(/\s+/);
  const per = 60 / wpm;
  let t = 0;
  const W = words.map((w) => {
    const o = { w, s: t, e: 0 };
    t += per * (w.length > 8 ? 1.2 : 1) + (/[.!?]["”']?$/.test(w) ? 0.55 : /[,;:—]["”']?$/.test(w) ? 0.25 : 0);
    o.e = t;
    return o;
  });
  const P: (typeof W)[] = [];
  let c: typeof W = [];
  for (const x of W) {
    c.push(x);
    if (/[.!?,;:—]["”']?$/.test(x.w) && c.length > 2) {
      P.push(c);
      c = [];
    }
  }
  if (c.length) {
    P.push(c);
  }
  let ft = 0;
  const F = P.map((ws) => {
    const look = 1.2 + ws.length * 0.12;
    const say = ws[ws.length - 1].e - ws[0].s + 0.5;
    const o = { txt: ws.map((x) => x.w).join(" "), s: ft, m: ft + look, e: ft + look + say };
    ft = o.e;
    return o;
  });
  return { W, F, total: mode === "flash" ? ft : t + 0.8 };
}
