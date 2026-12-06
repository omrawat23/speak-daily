import { Badge } from "@/components/ui/badge";
import { Banner, BannerDescription, BannerTitle } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Panel } from "@/panel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FOCUS, FW, LADDER, ROT } from "@/data";
import { dkey, speechSupported, store, streak, today, useSaved } from "@/lib/practice";

export type Mode = "full" | "quick" | "prompter" | "deck" | "sides";

export function todayFw() {
  const d = new Date();
  const w = d.getDay();
  if (ROT[w]) {
    return ROT[w] as string;
  }
  const k = Object.keys(FW).filter((x) => x !== "SIDES");
  return k[Math.floor(d.getTime() / 864e5) % k.length];
}

export function Home({ onStart }: { onStart: (m: Mode) => void }) {
  const S = useSaved();
  const w = new Date().getDay();
  const fw = FW[todayFw()];
  const last = S.entries[S.entries.length - 1];
  const days = new Set(S.entries.map((e) => e.date));
  const didRep = !!S.reps[today()];
  const cells = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    return dkey(d);
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex items-center gap-3 border-b py-4">
        <span className="size-3 rounded-full bg-red-600" aria-hidden />
        <span className="text-lg font-semibold">Speak Daily</span>
        <span className="flex-1" />
        <Stat value={streak(S.entries)} label="day streak" />
        <Stat value={S.entries.length} label="sessions" />
      </header>

      <section className="grid gap-4 py-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel stretch>
          <CardHeader>
            <CardDescription>
              {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
            </CardDescription>
            <CardTitle className="text-3xl leading-tight font-semibold tracking-tight">Today: {fw.name}</CardTitle>
            <CardDescription className="text-base">
              {w === 0
                ? "Sunday: rewatch the week, then do one drill with a random framework."
                : `${fw.use}. Extra focus: ${FOCUS[w]}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {last?.fix ? (
              <Banner status="info">
                <BannerTitle>Your fix from last time</BannerTitle>
                <BannerDescription>{last.fix}</BannerDescription>
              </Banner>
            ) : null}
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3">
            <Button onClick={() => onStart("full")}>Full session · 12 min</Button>
            <Button variant="secondary" onClick={() => onStart("quick")}>
              Just the 2-minute drill
            </Button>
          </CardFooter>
        </Panel>

        <Panel stretch>
          <CardHeader>
            <CardTitle>Real-world rep</CardTitle>
            <CardDescription>
              Have one conversation on purpose today. Pick your current rung; stay on it until it feels boring.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup selectedIndex={S.rung} className="w-full">
              {LADDER.map((l, i) => (
                <RadioItem
                  key={l}
                  index={i}
                  label={`${i + 1}. ${l}`}
                  selected={i === S.rung}
                  onSelect={() => store.set({ rung: i })}
                />
              ))}
            </RadioGroup>
          </CardContent>
          <CardFooter>
            <Button
              variant={didRep ? "secondary" : "primary"}
              className="w-full"
              onClick={() => {
                const reps = { ...S.reps };
                if (reps[today()]) {
                  delete reps[today()];
                } else {
                  reps[today()] = true;
                }
                store.set({ reps });
              }}
            >
              {didRep ? "Rep done today ✓" : "I did today's rep"}
            </Button>
          </CardFooter>
        </Panel>
      </section>

      <section className="pb-6">
        <h2 className="mb-3 text-xl font-semibold">Play</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <PlayCard
            title="Teleprompter"
            text="A random passage, from deep oceans to coffee to procrastination. Read it as it appears word by word, karaoke-style, or flash-and-deliver from memory."
            action="Open teleprompter"
            onClick={() => onStart("prompter")}
          />
          <PlayCard
            title="Topic deck"
            text="HIMYM, Breaking Bad, Friends, Attack on Titan, Hajime no Ippo, sport, history, tech, courtroom, or anything you type. Each prompt comes with a framework."
            action="Surprise me"
            onClick={() => onStart("deck")}
          />
          <PlayCard
            title="Argue both sides"
            text="A random claim, from homework to space travel. Argue it for 30 seconds; a buzzer flips you, and you argue the opposite for 30 more."
            action="Start a debate"
            onClick={() => onStart("sides")}
          />
        </div>
        <div className="mt-4">
          <Switch
            label={
              speechSupported
                ? "Live transcript and words per minute while you record (Chrome or Edge; the browser's speech service turns your voice into text)"
                : "Live transcript needs Chrome or Edge"
            }
            checked={speechSupported && S.tr}
            disabled={!speechSupported}
            onToggle={() => store.set({ tr: !S.tr })}
          />
        </div>
      </section>

      <section className="pb-6">
        <h2 className="mb-3 text-xl font-semibold">Last 30 days</h2>
        <div className="grid grid-cols-15 gap-1 md:grid-cols-30">
          {cells.map((k, i) => (
            <div
              key={k}
              title={k}
              className={`relative aspect-square rounded ${days.has(k) ? "bg-foreground" : "bg-muted"} ${i === 29 ? "outline-2 outline-offset-1 outline-red-600" : ""}`}
            >
              {S.reps[k] ? <span className="absolute right-[12%] bottom-[12%] size-[30%] rounded-full bg-red-600" /> : null}
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge color="gray">drill done</Badge>
          <Badge color="red">real-world rep</Badge>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Log</h2>
        <ScrollArea orientation="horizontal" className="w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Topic</TableHead>
                <TableHead>WPM</TableHead>
                <TableHead>Flagged</TableHead>
                <TableHead>Fix for next time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {S.entries.length ? (
                S.entries
                  .slice()
                  .reverse()
                  .map((e, i) => (
                    <TableRow key={e.at} index={i}>
                      <TableCell className="whitespace-nowrap">{e.date}</TableCell>
                      <TableCell>{FW[e.fw] ? FW[e.fw].name : e.fw}</TableCell>
                      <TableCell>{e.topic}</TableCell>
                      <TableCell className="tabular-nums">{e.wpm || "–"}</TableCell>
                      <TableCell>{e.flags.join(", ") || "–"}</TableCell>
                      <TableCell>{e.fix}</TableCell>
                    </TableRow>
                  ))
              ) : (
                <TableEmpty columns={6} title="No sessions yet" description="Your first one takes two minutes." />
              )}
            </TableBody>
          </Table>
        </ScrollArea>
        <p className="text-muted-foreground mt-4 text-sm">
          Saved in this browser only. Based on “How to Speak Articulately” (Yasir Khan) and “Learn to speak, or die”
          (Faazil).
        </p>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-right leading-tight">
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      <div className="text-muted-foreground text-xs">{label}</div>
    </div>
  );
}

function PlayCard({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) {
  return (
    <Panel stretch className="flex flex-col">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{text}</CardDescription>
      </CardHeader>
      <CardFooter className="mt-auto">
        <Button variant="secondary" onClick={onClick}>
          {action}
        </Button>
      </CardFooter>
    </Panel>
  );
}
