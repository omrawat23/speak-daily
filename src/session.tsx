import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Banner, BannerDescription, BannerTitle } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Panel } from "@/panel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckboxGroup, CheckboxItem } from "@/components/ui/checkbox-group";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsItem } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ThinkingStep, ThinkingSteps, ThinkingStepsContent, ThinkingStepsHeader } from "@/components/ui/thinking-steps";
import { DECK, FW, HUB, LADDER, MOTIONS, PASS, PAUSED, PROMPTS, TOPICS } from "@/data";
import { todayFw, type Mode } from "@/home";
import {
  beep,
  buildTimeline,
  fmt,
  media,
  pick,
  recorder,
  speechStats,
  store,
  today,
  transcript,
  useClip,
  useMediaState,
  useSaved,
  useTranscript,
  type Timeline,
} from "@/lib/practice";

interface Step {
  id: string;
  title: string;
  secs: number;
  how: string;
  record?: boolean;
  cam?: boolean;
  mic?: boolean;
}
const WARM: Step[] = [
  { id: "enun", title: "Enunciate", secs: 60, how: "Read the card aloud, slowly. Open your mouth wide and sound out every syllable. It should feel ridiculous; it sounds clear." },
  { id: "vol", title: "Volume", secs: 60, how: "Read it again, loud enough to feel uncomfortable. Keep the bar past the marker. If it feels fake or too much, you are doing it right.", mic: true },
  { id: "pause", title: "Pauses", secs: 60, how: "Stop for one beat at every slash. Take a longer pause at the double bar, then let the last lines land slowly." },
  { id: "var", title: "Variation", secs: 60, how: "Keep talking about anything (your day works). Switch delivery every time the cue changes." },
  { id: "body", title: "Body", secs: 60, how: "Stand up. Talk about your plan for today with open hands and deliberate gestures. No fidgeting, no hiding your hands, no shrinking.", cam: true },
];
const DRILL: Step[] = [
  { id: "topic", title: "Pick topic", secs: 0, how: "Take the topic or reroll it. Change the framework if you want." },
  { id: "think", title: "Think", secs: 10, how: "Who is listening? What should they think or feel afterwards? That is your one point. Map it onto the framework below." },
  { id: "speak", title: "Speak", secs: 60, how: "Talk off the cuff. Follow the highlighted cue as time moves.", cam: true, record: true },
  { id: "review", title: "Review", secs: 0, how: "Watch it back. Tick only what went wrong, then pick one fix for tomorrow." },
];
const REP: Step = { id: "rep", title: "Real-world rep", secs: 0, how: "One conversation on purpose today, at your current rung." };
const PROMPT: Step = { id: "prompter", title: "Teleprompter", secs: 0, how: "", cam: true, record: true };
const PMODES = [
  { k: "reveal", label: "Reveal", how: "Words appear at your speed. Say each one as it lands, and never get ahead of the screen." },
  { k: "karaoke", label: "Karaoke", how: "The whole passage is visible. Keep your voice on the highlighted word and stop at every full stop." },
  { k: "flash", label: "Flash and deliver", how: "Each phrase shows for a moment, then hides. Look at the camera and deliver it from memory." },
] as const;
const FW_KEYS = Object.keys(FW).filter((k) => k !== "SIDES");
const VAR_CUES = ["FAST", "SLOW", "LOUD", "whisper", "PAUSE…", "NORMAL"];

function randomPassage(prev: number) {
  let i = prev;
  let n = 0;
  while ((i === prev || i < 0) && n < 20) {
    i = Math.floor(Math.random() * PROMPTS.length);
    n++;
  }
  return i;
}
function deckPool(cat: string) {
  const all = DECK.concat(store.get().mine.map((t) => ["Mine", "PREP", t] as [string, string, string]));
  return cat === "All" ? all : all.filter((d) => d[0] === cat);
}

export function Session({ mode, onExit }: { mode: Mode; onExit: () => void }) {
  const S = useSaved();
  const steps = useMemo(() => (mode === "full" ? [...WARM, ...DRILL, REP] : mode === "prompter" ? [PROMPT, DRILL[3]] : DRILL), [mode]);
  const [cur, setCur] = useState(0);
  const [run, setRun] = useState(false);
  const [left, setLeft] = useState(steps[0].secs);
  const [deckCat, setDeckCat] = useState("All");
  const [custom, setCustom] = useState(false);
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [fix, setFix] = useState("");
  const [fixTouched, setFixTouched] = useState(false);
  const [ownTopic, setOwnTopic] = useState("");
  const [{ fw, topic }, setTopicState] = useState(() => {
    if (mode === "deck") {
      const d = pick(deckPool("All"));
      return { fw: d[1], topic: d[2] };
    }
    if (mode === "sides") {
      return { fw: "SIDES", topic: pick(MOTIONS) };
    }
    if (mode === "prompter") {
      return { fw: "Teleprompter", topic: "" };
    }
    const f = todayFw();
    return { fw: f, topic: pick(TOPICS[f]) };
  });
  const [promKey, setPromKey] = useState(0);
  const curRef = useRef(0);
  const recSecs = useRef(0);
  const elapsed = useRef(0);
  const lastSeg = useRef(-1);
  const st = steps[cur];
  const mstate = useMediaState();

  // the passage is chosen at random each time the teleprompter opens
  useEffect(() => {
    if (mode === "prompter") {
      const p = store.get().prom;
      store.set({ prom: { ...p, pi: randomPassage(p.pi) } });
    }
  }, [mode]);

  useEffect(() => {
    media.unlockAudio();
    recorder.clear();
    void media.get();
    return () => {
      transcript.stop();
      recorder.discard();
      media.release();
    };
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(steps.length - 1, i));
      if (recorder.state === "paused") {
        recorder.discard();
      } else if (recorder.state === "recording") {
        recorder.stop();
      }
      if (!steps[next].record) {
        transcript.stop();
      }
      curRef.current = next;
      lastSeg.current = -1;
      elapsed.current = 0;
      setRun(false);
      setCur(next);
      setLeft(steps[next].secs);
    },
    [steps],
  );

  const onRecStop = useCallback(() => {
    transcript.stop();
    if (steps[curRef.current].record) {
      goTo(curRef.current + 1);
    }
  }, [goTo, steps]);

  const finishRecording = useCallback(
    (secs: number) => {
      recSecs.current = secs;
      setRun(false);
      if (!recorder.stop()) {
        transcript.stop();
        goTo(curRef.current + 1);
      }
    },
    [goTo],
  );

  const toggle = useCallback(async () => {
    if (!run && (st.record || st.cam) && !media.stream) {
      await media.get();
    }
    if (run) {
      setRun(false);
      if (st.record) {
        recorder.pause();
      }
      return;
    }
    if (st.record) {
      if (recorder.state === "paused") {
        recorder.resume();
      } else {
        transcript.start();
        recorder.start(onRecStop);
      }
    }
    beep(660);
    setRun(true);
  }, [run, st, onRecStop]);

  const skip = useCallback(() => {
    if (st.record) {
      const secs = st.id === "prompter" ? elapsed.current : st.secs - left;
      if (recorder.state !== "inactive") {
        recSecs.current = secs;
        setRun(false);
        recorder.stop();
        return;
      }
      recSecs.current = secs;
    }
    goTo(cur + 1);
  }, [st, left, cur, goTo]);

  // one-second timer for every timed step except the teleprompter
  useEffect(() => {
    if (!run || st.id === "prompter" || !st.secs) {
      return;
    }
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [run, st]);

  useEffect(() => {
    if (!run || !st.secs || st.id === "prompter") {
      return;
    }
    if (left > 0 && left <= 3) {
      beep(880, 0.08);
    }
    if (st.id === "speak") {
      const t = st.secs - left;
      const segs = FW[fw].segs;
      let i = segs.findIndex((s) => t < s[1]);
      if (i < 0) {
        i = segs.length - 1;
      }
      if (i !== lastSeg.current) {
        if (lastSeg.current >= 0) {
          beep(fw === "SIDES" ? 440 : 740, fw === "SIDES" ? 0.45 : 0.08);
        }
        lastSeg.current = i;
      }
    }
    if (left <= 0) {
      beep(520, 0.35);
      if (st.record) {
        finishRecording(st.secs);
      } else {
        goTo(cur + 1);
      }
    }
  }, [left, run, st, fw, cur, goTo, finishRecording]);

  // keyboard: space start/pause, arrows next/back
  const keys = useRef({ toggle, skip, back: () => goTo(cur - 1), timed: !!st.secs || st.id === "prompter" });
  keys.current = { toggle, skip, back: () => goTo(cur - 1), timed: !!st.secs || st.id === "prompter" };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : document.body;
      if (t.closest("input,textarea,select,[contenteditable]")) {
        return;
      }
      if (e.key === " ") {
        if (t.closest("button,[role=button],[role=tab],[role=radio],[role=checkbox],[role=switch]")) {
          return;
        }
        if (keys.current.timed) {
          e.preventDefault();
          void keys.current.toggle();
        }
      } else if (e.key === "ArrowRight") {
        keys.current.skip();
      } else if (e.key === "ArrowLeft") {
        keys.current.back();
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const setTopic = (t: string, f = fw) => setTopicState({ fw: f, topic: t });
  const reroll = () => {
    if (mode === "deck") {
      const p = deckPool(deckCat);
      let d = pick(p);
      for (let n = 0; d[2] === topic && p.length > 1 && n < 20; n++) {
        d = pick(p);
      }
      setTopicState({ fw: d[1], topic: d[2] });
    } else {
      const pool = mode === "sides" ? MOTIONS : TOPICS[fw];
      let t = pick(pool);
      for (let n = 0; t === topic && n < 20; n++) {
        t = pick(pool);
      }
      setTopic(t);
    }
    setCustom(false);
  };
  const fixFor = (set: Set<number>) => {
    const all = HUB.flatMap(([, items]) => items);
    const first = [...set].sort((a, b) => a - b)[0];
    return first === undefined ? "" : all[first][2];
  };
  const title = { full: "Full session", quick: "2-minute drill", deck: "Topic deck", sides: "Argue both sides", prompter: "Teleprompter" }[mode];
  const prom = S.prom;
  const passage = prom.pi < 0 && prom.own ? { t: "My text", s: prom.own } : PROMPTS[Math.max(0, Math.min(PROMPTS.length - 1, prom.pi))];

  let body: ReactNode = null;
  if (st.id === "prompter") {
    const resetPrompter = (patch: Partial<typeof prom>) => {
      recorder.discard();
      transcript.stop();
      setRun(false);
      store.set({ prom: { ...prom, ...patch } });
      setPromKey((k) => k + 1);
    };
    const tl = buildTimeline(passage.s, prom.wpm, prom.mode);
    const modeIdx = PMODES.findIndex((m) => m.k === prom.mode);
    body = (
      <Prompter
        key={promKey + passage.t + prom.mode + prom.wpm}
        tl={tl}
        mode={prom.mode}
        run={run}
        elapsed={elapsed}
        onDone={(total) => {
          beep(520, 0.35);
          finishRecording(total);
        }}
        header={
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground">{passage.t}</span>
            <Button variant="secondary" size="compact" onClick={() => resetPrompter({ pi: randomPassage(prom.pi) })}>
              ↻ Random passage
            </Button>
          </div>
        }
        settings={
          <>
            <Tabs selectedIndex={modeIdx} onSelect={(i) => resetPrompter({ mode: PMODES[i].k })}>
              {PMODES.map((m, i) => (
                <TabsItem key={m.k} index={i} label={m.label} />
              ))}
            </Tabs>
            <p className="text-muted-foreground text-sm">{PMODES[modeIdx].how}</p>
            <div>
              <Slider
                label="Words per minute"
                value={prom.wpm}
                min={100}
                max={200}
                step={10}
                showValue
                onChange={(v) => resetPrompter({ wpm: v as number })}
              />
              <p className="text-muted-foreground mt-1 text-sm">Speed ladder: 120, then 150, then 180.</p>
            </div>
            <Accordion type="single" collapsible>
              <AccordionItem value="own">
                <AccordionTrigger>Use your own text</AccordionTrigger>
                <AccordionContent>
                  <OwnText initial={prom.own} onUse={(v) => resetPrompter({ own: v, pi: -1 })} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </>
        }
        controls={
          <div className="flex flex-1 flex-col gap-2">
            <Button variant={run ? "secondary" : "primary"} className="w-full" onClick={() => void toggle()}>
              {run ? "Pause" : elapsed.current > 0 ? "Resume" : "● Start recording"}
            </Button>
            <Button variant="secondary" className="w-full" onClick={skip}>
              {elapsed.current > 0 ? "Finish and review →" : "Skip →"}
            </Button>
            <p className="text-muted-foreground text-xs">Space start / pause · → next</p>
          </div>
        }
      />
    );
  } else if (st.secs) {
    let main: ReactNode = null;
    if (st.id === "enun" || st.id === "vol") {
      main = (
        <>
          <Cue>{PASS[new Date().getDate() % PASS.length]}</Cue>
          {st.id === "vol" ? <Meter /> : null}
        </>
      );
    } else if (st.id === "pause") {
      main = (
        <Cue>
          <span
            dangerouslySetInnerHTML={{
              __html: PAUSED.replace(/<mark>/g, '<span class="text-red-600">')
                .replace(/<\/mark>/g, "</span>")
                .replace(/\/\//g, '<span class="text-red-600">‖</span>')
                .replace(/ \/ /g, ' <span class="text-red-600">/</span> '),
            }}
          />
        </Cue>
      );
    } else if (st.id === "var") {
      main = (
        <>
          <div className="py-4 text-center text-6xl tracking-tight text-red-600 sm:text-7xl">{VAR_CUES[Math.floor((st.secs - left) / 8) % VAR_CUES.length]}</div>
          <Cue small>Fast is not good, slow is not good, loud is not good. Changing between them is what keeps people listening.</Cue>
        </>
      );
    } else if (st.id === "body") {
      main = <LiveVideo rec={false} label="LIVE" />;
    } else if (st.id === "think") {
      main = (
        <>
          <Cue>
            <span className="text-red-600">{FW[fw].name}</span> · {topic}
          </Cue>
          <Segs fw={fw} active={-1} />
        </>
      );
    } else if (st.id === "speak") {
      const t = st.secs - left;
      const segs = FW[fw].segs;
      let si = segs.findIndex((s) => t < s[1]);
      if (si < 0) {
        si = segs.length - 1;
      }
      main = (
        <>
          <LiveVideo rec={run} label={run ? `REC ${fmt(t)}` : "LIVE"} />
          {fw === "SIDES" ? <div className="text-center text-5xl tracking-tight text-red-600">{run || t > 0 ? (si === 0 ? "FOR" : "AGAINST") : "FOR"}</div> : null}
          <Cue small>
            <span className="text-red-600">{FW[fw].name}</span> · {topic}
          </Cue>
          <Segs fw={fw} active={run || t > 0 ? si : -1} />
          <LiveTranscript />
        </>
      );
    }
    body = (
      <>
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
          <Ring total={st.secs} left={left} live={run} />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{st.title}</h1>
            <p className="text-muted-foreground mt-2 max-w-prose">{st.how}</p>
          </div>
        </div>
        {main}
        <Controls>
          <Button variant="secondary" onClick={() => goTo(cur - 1)} disabled={cur === 0}>
            ← Back
          </Button>
          <span className="flex-1" />
          <Button variant={st.record ? "destructive" : "primary"} onClick={() => void toggle()}>
            {run ? "Pause" : st.record ? (left < st.secs ? "Resume" : "● Start recording") : left < st.secs ? "Resume" : "Start"}
          </Button>
          <Button variant="secondary" onClick={skip}>
            Skip →
          </Button>
        </Controls>
      </>
    );
  } else if (st.id === "topic") {
    const cats = ["All", ...new Set(DECK.map((d) => d[0])), ...(S.mine.length ? ["Mine"] : [])];
    const fwIdx = FW_KEYS.indexOf(fw);
    body = (
      <>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your topic</h1>
          <p className="text-muted-foreground mt-2 max-w-prose">
            {mode === "sides"
              ? "Argue it is true for 30 seconds. At the buzzer, switch and argue it is false."
              : mode === "deck"
                ? "Pick a category or let it surprise you. Each prompt comes with a framework; change it if you like."
                : st.how}
          </p>
        </div>
        {mode === "deck" ? (
          <ScrollArea orientation="horizontal" className="w-full pb-2">
            <Tabs
              selectedIndex={Math.max(0, cats.indexOf(deckCat))}
              onSelect={(i) => {
                const c = cats[i];
                setDeckCat(c);
                const d = pick(deckPool(c));
                setTopicState({ fw: d[1], topic: d[2] });
                setCustom(false);
              }}
            >
              {cats.map((c, i) => (
                <TabsItem key={c} index={i} label={c} />
              ))}
            </Tabs>
          </ScrollArea>
        ) : null}
        <Panel>
          <CardContent className="py-6 text-2xl leading-snug sm:text-3xl">{topic}</CardContent>
        </Panel>
        {mode !== "sides" ? (
          <ScrollArea orientation="horizontal" className="w-full pb-2">
            <Tabs
              selectedIndex={Math.max(0, fwIdx)}
              onSelect={(i) => {
                const f = FW_KEYS[i];
                if (mode !== "deck" && !custom) {
                  setTopicState({ fw: f, topic: pick(TOPICS[f]) });
                } else {
                  setTopicState({ fw: f, topic });
                }
              }}
            >
              {FW_KEYS.map((k, i) => (
                <TabsItem key={k} index={i} label={FW[k].name} />
              ))}
            </Tabs>
          </ScrollArea>
        ) : null}
        <p className="text-muted-foreground text-sm">{FW[fw].use}</p>
        <Segs fw={fw} active={-1} />
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = ownTopic.trim();
            if (!v) {
              return;
            }
            setTopic(v);
            setCustom(true);
            setOwnTopic("");
            if (mode === "deck" && !S.mine.includes(v)) {
              store.set({ mine: [...S.mine, v] });
            }
          }}
        >
          <Input
            className="flex-1"
            value={ownTopic}
            onChange={(e) => setOwnTopic(e.target.value)}
            placeholder={mode === "sides" ? "Or type any claim to argue" : "Or type any topic in the world"}
            aria-label="Your own topic"
          />
          <Button type="submit" variant="secondary">
            Use
          </Button>
        </form>
        <Controls>
          <Button variant="secondary" onClick={() => goTo(cur - 1)} disabled={cur === 0}>
            ← Back
          </Button>
          <Button variant="secondary" onClick={reroll}>
            {mode === "deck" ? "↻ Surprise me" : "↻ Another topic"}
          </Button>
          <span className="flex-1" />
          <Button onClick={() => goTo(cur + 1)}>Start thinking →</Button>
        </Controls>
      </>
    );
  } else if (st.id === "review") {
    body = (
      <Review
        recSecs={recSecs.current}
        flags={flags}
        onFlag={(i) => {
          const n = new Set(flags);
          if (n.has(i)) {
            n.delete(i);
          } else {
            n.add(i);
          }
          setFlags(n);
          if (!fixTouched) {
            setFix(fixFor(n));
          }
        }}
        fix={fix}
        onFix={(v) => {
          setFix(v);
          setFixTouched(true);
        }}
        onBack={() => goTo(cur - 1)}
        onSave={(wpm) => {
          const names = HUB.flatMap(([, items]) => items.map((x) => x[0]));
          store.set({
            entries: [
              ...S.entries,
              {
                date: today(),
                at: new Date().toISOString(),
                fw,
                topic: mode === "prompter" ? passage.t : topic,
                wpm: wpm || undefined,
                flags: [...flags].sort((a, b) => a - b).map((i) => names[i]),
                fix: fix.trim(),
              },
            ],
          });
          if (cur < steps.length - 1) {
            goTo(cur + 1);
          } else {
            onExit();
          }
        }}
      />
    );
  } else if (st.id === "rep") {
    body = (
      <>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Today's real-world rep</h1>
          <p className="text-muted-foreground mt-2">{st.how}</p>
        </div>
        <Cue>
          <span className="text-red-600">Rung {S.rung + 1}:</span> {LADDER[S.rung]}
        </Cue>
        <p className="text-muted-foreground max-w-prose">
          Before any message, email or meeting answer today, say your main point in one sentence first. Tick the rep on the home screen once you've done it.
        </p>
        <Controls>
          <Button variant="secondary" onClick={() => goTo(cur - 1)}>
            ← Back
          </Button>
          <span className="flex-1" />
          <Button onClick={onExit}>Finish</Button>
        </Controls>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
      <header className="flex items-center gap-3 border-b py-3">
        <span className="size-3 rounded-full bg-red-600" aria-hidden />
        <span className="font-semibold">{title}</span>
        <span className="flex-1" />
        <Button variant="secondary" onClick={onExit}>
          Exit
        </Button>
      </header>
      <div className={`grid gap-6 pt-5 ${st.id === "prompter" ? "" : "lg:grid-cols-[minmax(0,1fr)_280px]"}`}>
        <div className="flex min-w-0 flex-col gap-4">
          {mstate === "none" && (st.cam || st.record) ? (
            <Banner status="warning">
              <BannerTitle>No camera</BannerTitle>
              <BannerDescription>Allow camera and microphone in the address bar, then press Start again.</BannerDescription>
            </Banner>
          ) : null}
          {body}
        </div>
        <aside className={st.id === "prompter" ? "hidden" : "order-first lg:order-none"}>
          <ThinkingSteps open className="w-full">
            <ThinkingStepsHeader meta={`Step ${cur + 1} of ${steps.length}`}>Session</ThinkingStepsHeader>
            <ThinkingStepsContent>
              {steps.map((s, i) => (
                <ThinkingStep
                  key={s.id}
                  label={s.title}
                  status={i < cur ? "complete" : i === cur ? "active" : "upcoming"}
                  meta={s.secs ? (s.secs < 60 ? `${s.secs} s` : fmt(s.secs)) : undefined}
                  isLast={i === steps.length - 1}
                />
              ))}
            </ThinkingStepsContent>
          </ThinkingSteps>
          <p className="text-muted-foreground mt-3 hidden text-xs lg:block">Space start / pause · → next · ← back</p>
        </aside>
      </div>
    </div>
  );
}

/* ---------- pieces ---------- */
/** The scrolling element inside a Fluid ScrollArea (Radix viewport, or the native one on touch). */
function viewportOf(root: HTMLElement | null) {
  return root?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;
}

function Controls({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 pt-2">{children}</div>;
}

function Cue({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <Panel>
      <CardContent className={small ? "py-4 text-lg leading-relaxed" : "py-6 text-xl leading-relaxed sm:text-2xl"}>{children}</CardContent>
    </Panel>
  );
}

function Ring({ total, left, live, small }: { total: number; left: number; live: boolean; small?: boolean }) {
  const r = 74;
  const c = 2 * Math.PI * r;
  return (
    <div className={`relative shrink-0 ${small ? "size-24" : "mx-auto size-36 sm:size-40"}`}>
      <svg viewBox="0 0 170 170" className="size-full -rotate-90">
        <circle cx="85" cy="85" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
        <circle
          cx="85"
          cy="85"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, left) / total)}
          className={`${live ? "stroke-red-600" : "stroke-foreground"} transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none`}
        />
      </svg>
      <div className={`absolute inset-0 grid place-items-center font-semibold tabular-nums ${small ? "text-2xl" : "text-4xl"}`}>{fmt(Math.max(0, Math.ceil(left)))}</div>
    </div>
  );
}

function Segs({ fw, active }: { fw: string; active: number }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${FW[fw].segs.length}, minmax(0, 1fr))` }}>
      {FW[fw].segs.map(([n, , h], i) => (
        <div key={n + i} className={`rounded-lg px-3 py-2 text-sm leading-tight ${i === active ? "bg-red-600 text-white" : "bg-muted"}`}>
          <div className="font-medium">{n}</div>
          <div className={i === active ? "text-white/85" : "text-muted-foreground"}>{h}</div>
        </div>
      ))}
    </div>
  );
}

function LiveVideo({ rec, label }: { rec: boolean; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const state = useMediaState();
  useEffect(() => {
    if (ref.current && media.stream && ref.current.srcObject !== media.stream) {
      ref.current.srcObject = media.stream;
    }
  }, [state]);
  return (
    <div className="relative aspect-video max-h-[52vh] overflow-hidden rounded-xl bg-black">
      <video ref={ref} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
      <div className="absolute top-3 left-3">
        <Badge color={rec ? "red" : "gray"}>{label}</Badge>
      </div>
      {state === "pending" ? (
        <div className="absolute inset-x-3 bottom-3">
          <Badge color="amber">Waiting for camera permission…</Badge>
        </div>
      ) : null}
    </div>
  );
}

function Meter() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (bar.current) {
        bar.current.style.width = `${media.level()}%`;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="bg-muted relative h-5 overflow-hidden rounded-full" aria-label="Microphone level">
      <div ref={bar} className="bg-foreground absolute inset-y-0 left-0 w-0" />
      <div className="absolute inset-y-0 left-[55%] w-0.5 bg-red-600" />
    </div>
  );
}

function LiveTranscript() {
  const text = useTranscript();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = viewportOf(ref.current);
    if (v) {
      v.scrollTop = v.scrollHeight;
    }
  }, [text]);
  if (!transcript.enabled()) {
    return null;
  }
  return (
    <ScrollArea ref={ref} className="bg-muted text-muted-foreground h-24 rounded-lg text-sm" viewportClassName="[&>div]:!block">
      <div className="px-4 py-3">{text || "Transcript appears here while you speak."}</div>
    </ScrollArea>
  );
}

function OwnText({ initial, onUse }: { initial: string; onUse: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <div className="flex flex-col gap-2 pt-1">
      <Textarea value={v} onChange={(e) => setV(e.target.value)} rows={5} placeholder="Paste any paragraph: a speech, an article, your own script" />
      <div>
        <Button variant="secondary" onClick={() => v.trim() && onUse(v.trim())}>
          Use this text
        </Button>
      </div>
    </div>
  );
}

function Prompter({
  tl,
  mode,
  run,
  elapsed,
  onDone,
  header,
  settings,
  controls,
}: {
  tl: Timeline;
  mode: "reveal" | "karaoke" | "flash";
  run: boolean;
  elapsed: MutableRefObject<number>;
  controls: ReactNode;
  onDone: (total: number) => void;
  header: ReactNode;
  settings: ReactNode;
}) {
  const [t, setT] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  useEffect(() => {
    elapsed.current = 0;
  }, [elapsed]);
  useEffect(() => {
    if (!run) {
      return;
    }
    const t0 = performance.now() - elapsed.current * 1000;
    let raf = 0;
    const loop = () => {
      const now = (performance.now() - t0) / 1000;
      elapsed.current = now;
      setT(now);
      if (now >= tl.total) {
        if (!done.current) {
          done.current = true;
          onDoneRef.current(tl.total);
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run, tl, elapsed]);

  let idx = 0;
  while (idx < tl.W.length && tl.W[idx].s <= t) {
    idx++;
  }
  useEffect(() => {
    const c = viewportOf(box.current);
    const el = c?.querySelector<HTMLElement>(`[data-i="${Math.max(0, idx - 1)}"]`);
    if (c && el) {
      const y = el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - c.clientHeight / 2;
      if (Math.abs(c.scrollTop - y) > 40) {
        c.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    }
  }, [idx]);

  const f = tl.F.find((x) => t < x.e) || tl.F[tl.F.length - 1];
  const look = t < f.m;
  const started = t > 0;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Teleprompter</h1>
          {header}
        </div>
        <ScrollArea ref={box} className="bg-muted h-[calc(100dvh-170px)] min-h-80 rounded-xl text-2xl leading-relaxed sm:text-[30px]" viewportClassName="[&>div]:!block">
          <div className="p-6 sm:p-10">
            {mode === "flash" ? (
              <div className={`grid min-h-[50dvh] place-items-center text-center ${started && !look ? "text-muted-foreground text-lg" : ""}`}>
                {!started ? "Press Start. Read the phrase, then look up and say it." : look ? f.txt : "Now say it. Eyes on the camera."}
              </div>
            ) : (
              tl.W.map((x, i) => {
                let cls = "";
                if (mode === "reveal" && i >= idx) {
                  cls = "invisible";
                } else if (i === idx - 1) {
                  cls = "text-red-600";
                } else if (mode === "karaoke" && i < idx - 1) {
                  cls = "text-muted-foreground";
                }
                return (
                  <span key={i} data-i={i} className={cls}>
                    {x.w}{" "}
                  </span>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>
      <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
        <LiveVideo rec={run} label={run ? `REC ${fmt(Math.floor(t))}` : "LIVE"} />
        <div className="flex items-center gap-4">
          <Ring total={Math.ceil(tl.total)} left={tl.total - t} live={run} small />
          {controls}
        </div>
        <LiveTranscript />
        {settings}
      </aside>
    </div>
  );
}

function Review({
  recSecs,
  flags,
  onFlag,
  fix,
  onFix,
  onBack,
  onSave,
}: {
  recSecs: number;
  flags: Set<number>;
  onFlag: (i: number) => void;
  fix: string;
  onFix: (v: string) => void;
  onBack: () => void;
  onSave: (wpm: number) => void;
}) {
  const clip = useClip();
  const text = useTranscript();
  const st = speechStats(text, recSecs);
  let base = 0;
  return (
    <>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Watch it back</h1>
        <p className="text-muted-foreground mt-2">Watch it back. Tick only what went wrong, then pick one fix for tomorrow.</p>
      </div>
      {clip ? (
        <>
          <div className="overflow-hidden rounded-xl bg-black">
            <video src={clip} controls playsInline className="aspect-video max-h-[52vh] w-full" />
          </div>
          <p className="text-muted-foreground text-sm">
            <a href={clip} download={`speak-${today()}.webm`} className="underline">
              Download this clip
            </a>{" "}
            · it is not stored anywhere else.
          </p>
        </>
      ) : (
        <Banner status="default">
          <BannerTitle>No recording this time</BannerTitle>
          <BannerDescription>The camera or mic was blocked, or the step was skipped.</BannerDescription>
        </Banner>
      )}
      {transcript.enabled() ? (
        text ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <StatBox value={st.wpm || "–"} label="words per minute" />
              <StatBox value={st.words} label="words" />
              <StatBox value={st.fillers} label="fillers caught" />
            </div>
            <p className="text-muted-foreground text-sm">
              {st.wpm ? (st.wpm < 120 ? "A little slow: conversation usually sits around 130 to 160. " : st.wpm > 175 ? "Fast: add pauses so each point lands. " : "Comfortable conversational pace. ") : ""}
              {st.top.length ? `Most repeated: ${st.top.map(([w, n]) => `${w} ×${n}`).join(", ")}.` : ""}
            </p>
            <Accordion type="single" collapsible>
              <AccordionItem value="tx">
                <AccordionTrigger>Transcript</AccordionTrigger>
                <AccordionContent>
                  <p className="text-muted-foreground text-sm leading-relaxed">{text}</p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">No transcript yet. It can take a few seconds to arrive, and needs the microphone allowed.</p>
        )
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {HUB.map(([g, items]) => {
          const start = base;
          base += items.length;
          const checked = new Set([...flags].filter((i) => i >= start && i < start + items.length).map((i) => i - start));
          return (
            <div key={g}>
              <h3 className="mb-2 font-semibold">{g}</h3>
              <CheckboxGroup checkedIndices={checked} className="w-full">
                {items.map(([n, q], j) => (
                  <CheckboxItem key={n} index={j} label={`${n}: ${q}`} checked={flags.has(start + j)} onToggle={() => onFlag(start + j)} />
                ))}
              </CheckboxGroup>
            </div>
          );
        })}
      </div>
      <Field>
        <FieldLabel htmlFor="fixIn">One fix for tomorrow</FieldLabel>
        <Input id="fixIn" value={fix} onChange={(e) => onFix(e.target.value)} placeholder="Tick the single worst one above" />
      </Field>
      <Controls>
        <Button variant="secondary" onClick={onBack}>
          ← Back
        </Button>
        <span className="flex-1" />
        <Button onClick={() => onSave(st.wpm)}>Save session</Button>
      </Controls>
    </>
  );
}

function StatBox({ value, label }: { value: ReactNode; label: string }) {
  return (
    <Panel>
      <CardContent className="py-3">
        <div className="text-3xl font-semibold tabular-nums">{value}</div>
        <div className="text-muted-foreground text-xs">{label}</div>
      </CardContent>
    </Panel>
  );
}
