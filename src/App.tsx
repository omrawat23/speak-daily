import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Home, type Mode } from "@/home";
import { Session } from "@/session";

export default function App() {
  const [mode, setMode] = useState<Mode | null>(null);
  // the whole page scrolls inside Fluid's ScrollArea; keyed so each screen starts at the top
  return (
    <ScrollArea key={mode ?? "home"} className="h-dvh" viewportClassName="[&>div]:!block">
      {mode ? <Session mode={mode} onExit={() => setMode(null)} /> : <Home onStart={setMode} />}
    </ScrollArea>
  );
}
