# Metro Typing (مترو تایپینگ)

A bilingual (**Persian & English**) 10-finger touch typing practice web app built with **Svelte 5** and **SvelteKit**, themed around the **Tehran Metro** network.

## Features

- **Tehran Metro Routes & Interchanges:** Practice typing station names across all 7 Tehran Metro lines, with interactive interchange switching and reverse-direction runs.
- **Bilingual Persian & English Typing:**
  - Cursive-safe Persian rendering using the **Estedad** font family (`liga` / `calt` preserved).
  - Smart **ZWNJ (`U+200C`) & ligature normalization** (supports `Shift+Space`, standard `Space`, continuous typing, and `U+FDF2` ligatures).
- **10-Finger Touch Typing Focus:**
  - Strict error blocking that pauses progression on mistyped keys until the correct character is entered, paired with low-latency **Web Audio API** error feedback (with mute toggle).
  - Built-in **Touch Typing Guide** (`راهنما`) in the header bar.
- **Standard Typing Metrics & Telemetry:**
  - Timer starts strictly on the first keypress and pauses cleanly during modals/pause.
  - Standard 5-character-word **Net WPM**, **Raw WPM**, **Accuracy (%)**, and character breakdown summary, saved locally in `localStorage`.
- **Soft-Bento UI & Light/Dark Mode:**
  - Clean Soft-Bento cards, **5×7 LED dot-matrix** SVG numerals for live KPIs, live zoomed-out SVG metro map with line colors, and persistent Light/Dark mode toggle.

## Getting Started

Install dependencies:

```sh
npm install
```

Start the development server:

```sh
npm run dev

# or open directly in the browser
npm run dev -- --open
```

## Type Checking & Production Build

```sh
npm run check
npm run build
npm run preview
```
