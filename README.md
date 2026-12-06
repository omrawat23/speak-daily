# Speak Daily

A low-friction daily speaking-practice site. Open it, press one button, talk to your camera, watch it back, fix one thing tomorrow.

Live: https://speak-daily-gamma.vercel.app

## What's in it

- **Full session (12 min):** five 1-minute warm-ups (enunciation, volume with a live mic meter, pauses, variation cues, body), then the 2-minute drill and a real-world rep.
- **2-minute drill:** random topic → 10 s think → 60 s camera recording with framework cues (PREP, What/So what/Now what, Past/Present/Future, Story, X is like Y, 1-1-1) → review.
- **Teleprompter:** a random passage on a general topic (oceans, coffee, procrastination, bridges…); read it as it appears word by word (Reveal), follow the red word (Karaoke), or read a phrase and deliver it from memory (Flash). Adjustable 100–200 words per minute, or paste your own text.
- **Topic deck:** prompts from HIMYM, Breaking Bad, Friends, Attack on Titan, Hajime no Ippo, sport, history, tech, courtroom and life, each paired with a framework. Add your own topics.
- **Argue both sides:** a random claim (homework, space travel, cash…), 30 seconds for, a buzzer, 30 seconds against.
- **Live transcript (Chrome/Edge):** words per minute, word count, fillers caught and most repeated words after each recording.
- **Review:** the Hear / Understand / Believe scorecard, one fix for tomorrow, streak, 30-day strip and log.

Everything is stored in your browser (localStorage); recordings never leave your device.

## Run locally

Vite + React + Tailwind. Every UI component comes from [Fluid Functionalism](https://www.fluidfunctionalism.com) (shadcn registry).

```
npm install
npm run dev
```

Then open http://localhost:5173 (the camera needs localhost or https).

Based on ideas from *How to Speak Articulately* (Yasir Khan) and *Learn to speak, or die* (Faazil). Teleprompter passages are original writing.
