# Architecture

[简体中文](zh-CN/architecture.md) · [Documentation](README.md)

vistep is a static website with client-side experiments. There is no visitor account system, application backend or live AI inference service. Articles and transcripts remain readable without JavaScript.

## Data flow

```mermaid
flowchart LR
  T[Topic registry + bilingual MDX] --> A[Astro pages]
  T --> S[Sitemap + structured data + social images]
  N[Spoken scripts] --> G[Narration production before deployment]
  G --> F[Measured chapter timeline + static MP3]
  F --> P[Shared player]
  P --> D[Scene director]
  D --> M[Scientific model / Worker]
  M --> R[SVG / Canvas / Three.js]
```

## Responsibilities

| Location                                                          | Responsibility                                                                                                          |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/layouts/Base.astro`, `src/components/SiteHeader.astro`       | Shared page shell, metadata, navigation and language switch                                                             |
| `src/data/topics.ts`                                              | Topic identity, descriptions, related topics and technical sources                                                      |
| `src/content/`, `src/content/en/`                                 | Prerendered MDX articles                                                                                                |
| `src/data/discovery-metadata.ts`                                  | Single bilingual category taxonomy, editorial starting ages and bilingual search aliases                                |
| `src/components/DiscoveryCatalog.astro`, `src/lib/discovery.ts`   | Static topic index, card batches, filter URLs and history restoration                                                   |
| `src/pages/catalog.json.ts`                                       | Optional bilingual search index                                                                                         |
| `src/components/HomeObject.tsx`, `src/lib/print-preview.ts`       | Six printing stages shared by the 3D preview and its cross section                                                      |
| `src/components/pages/LessonPage.astro`, `src/components/lesson/` | Lesson heading, experiment, transcript, article, sources and related topics                                             |
| `src/data/curricula.ts`, `src/components/teaching/`               | Textbook order, book and section navigation, lesson context and playback selection                                      |
| `src/data/experiments.ts`, `src/components/Experiment.tsx`        | Explicit dynamic imports with a lazy React component created for the requested scene                                    |
| `src/i18n/server/island-dictionary.ts`, `src/components/english/` | Selects translations for each English island at build time                                                              |
| `src/components/covers/`, `TopicCover.astro`, `ObjectCover.astro` | Scene artwork shared by catalog, homepage fallback and social compositions. Entry points choose the appropriate framing |
| `src/lib/svg-cover.ts`, `src/lib/png.ts`                          | Sampled curve simplification, coordinate rounding and embedded raster layers                                            |
| `src/data/raster-covers.ts`, `src/pages/covers/[slug].png.ts`     | Renders each topic's SVG as an 800×460 PNG for the catalog                                                              |
| `src/data/narration.json`                                         | Bilingual chapter writing and production timing                                                                         |
| `src/data/film-timeline.json`, `audio-tracks.json`                | Generated publishing metadata; Astro passes only the current film and language track into the client island             |
| `src/data/audio-manifest.json`                                    | Full recording provenance and measured cue boundaries                                                                   |
| `src/components/lab/Showcase.tsx`, `FilmControls.tsx`             | Playback clock, exploration mode, captions, keyboard seeking and chapter navigation                                     |
| `src/components/lab/useNarration.ts`, `useFilmLinks.ts`           | Audio playback and recovery, timestamp links and playback state across languages                                        |
| `src/components/experiments/`                                     | Independent scene compositions and chapter directors                                                                    |
| `src/components/three/`                                           | Procedural geometry, cameras, materials and 2D alternatives                                                             |
| `src/models/`, `src/workers/`                                     | Testable calculations and expensive background work                                                                     |
| `src/i18n/`, `src/data/seo.ts`                                    | Language negotiation, translations and search metadata                                                                  |
| `src/pages/social/`                                               | Social PNGs generated from the existing cover artwork                                                                   |

`drafts/` is an optional workspace created by `pnpm scene:new`; it is not a prerequisite for scene production and does not generate public routes. Complete registration and content integration are still required. See the [production guide](creating-a-scene.md).

Under `src/styles/`, `foundations.css` defines shared typography and colors. `navigation.css`, `home.css` and `discovery.css` cover the header, opening and catalog. `lesson.css` handles reading and `player.css` handles player controls. `teaching.css` and `teaching-lesson.css` separate the textbook directories from individual lesson context. Scene layouts still combine shared rules in `editorial.css` and `showcase.css` with per-scene files such as `printer.css`, `network.css` and `pendulum.css`.

## Browsing and lesson scope

Astro renders the first 12 cards and a complete, categorized list of topic links. `discovery-controller.ts` uses that list for filters and bilingual name search. Text queries fetch extra keywords and descriptions from `/catalog.json`. If the request fails, local search and filters still work. The opening image reuses the printer card's `/covers/printer.png`. The 3D preview loads when the figure enters view, with a 2D cross section shown during loading or on failure.

Textbook directories keep every volume and lesson linked in HTML. `src/components/teaching/guide.ts` follows the current section and searches across volumes by terms or exact printed page. The URL stores the query in `?q=` and the location in the fragment. Local storage remembers the last lesson opened per subject.

The player, transcript and JSON-LD share the lesson's `filmWindow`. Elapsed time starts at zero for the lesson. Transcript links and `hasPart` URLs use absolute `#t=` timestamps in the original film. Selecting a transcript timestamp pauses the film at that frame. The `LearningResource` lists only the selected chapters and their combined `timeRequired`. The linked `AudioObject` retains the full MP3 duration and transcript.

## Time and lifecycle

`FilmContext.ts` lets scenes read the shared clock without importing the player or collection metadata. Returning from exploration restores the previous playback state. Playback pauses offscreen and in background tabs. Reduced motion disables automatic playback. Once the player loads, the duration in the title bar doubles as a play, pause and replay button. It shares state with the main controls and stays clear of diagrams and captions.

Narration defaults on. The audio clock drives the picture, so buffering or an external audio pause stops playback. Manual sound preferences persist in local storage, with support for the earlier session preference. If autoplay is blocked, the film continues silently and **Listen** in the control bar starts narration at the current frame. Dismissing the prompt leaves the sound button available. If loading fails or playback stalls for 12 seconds, the silent clock takes over. Retrying starts at the current frame. Blob requests also time out after 12 seconds and abort on navigation. See [language selection](localization-and-seo.md).

Directors use chapter-relative progress, not hard-coded positions in an old short film. Measured narration windows can change without breaking shot selection. Seeking rebuilds history-dependent simulations with fixed time steps. The teaching Transformer reconstructs the requested training step in its Worker and freezes weights during generation.

`SpatialCanvas` redraws on model, camera, visibility or size changes. Three.js `Studio.tsx` stops scheduling frames when a film pauses. A seek, prop change, resize or return to view requests a fresh frame. Playback and exploration keep the loop running while visible. Unmounting releases Three.js resources, Workers and audio. Frame scheduling targets are ceilings. Real-device claims require recorded hardware and conditions.

## Browser support

The configured baseline is Chrome 108, Edge 108, Firefox 121 and Safari 15.4. Vite's build target and `BROWSER_BASELINE` in `src/lib/browser-support.ts` name the same versions. The inline startup check probes the shared prerequisites: ES modules, `findLast`, `structuredClone`, resize/intersection observers and CSS `:has()`, `svh` and `aspect-ratio`. A failed core probe reveals a notice naming the missing features and prevents experiment engines and the homepage object from loading; static articles and the catalog remain available. WebGL, Web Audio and Workers are optional scene capabilities, not site-wide admission requirements. Missing WebGL uses the existing 2D views, unavailable sound preserves silent playback, and Worker-dependent scenes use their existing local fallback or explicit error state. A Worker error state does not certify a complete interactive lesson for that scene.

The feature gate is not a complete compatibility or device-performance test. Models use `findLast`, playback uses `findLastIndex`, and the brand animation uses `color-mix()` for color interpolation; do not infer that the project avoids all recent JavaScript or CSS features. Review the minimum browser versions when adding APIs. Runtime failures after the gate passes, such as unavailable WebGL, blocked audio or a Worker error, use the relevant scene's fallback or retry controls.

## Model boundaries

The table summarizes the original twelve scenes. The [full catalog](catalog.md) links all registered scenes to their articles, where each model's scope and sources are maintained.

| Exploration  | Implemented model and teaching limits                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bicycle      | Steady-state force and power with gradient, rolling resistance, drag and efficiency. Shared chain pitch and a solved closed loop; shifting switches tensioned configurations, without simulating a derailleur. |
| Refrigerator | Energy balance `Q_out = Q_in + W`, with assumed COP. Refrigerant paths illustrate a cycle, not a calibrated appliance.                                                                                         |
| Printer      | Monochrome electrophotography with shared gear module, closed belt and coordinated surface speed. Layout and timing are explanatory.                                                                           |
| Noise        | Sinusoidal superposition, amplitude, phase and delay; not a full headset controller or spatial acoustic solver.                                                                                                |
| GPS          | Local-coordinate range fitting and clock bias, including geometry sensitivity. Not a real receiver implementation.                                                                                             |
| Network      | Serial teaching stages for HTTP/2 over TCP and TLS 1.3. Delays are inputs, not a measurement of the reader's network.                                                                                          |
| JPEG         | Actual 8×8 DCT, quantization and IDCT; additional chroma averaging and zigzag illustrations. No complete JPEG file or claimed encoded file size.                                                               |
| Transformer  | One layer, one head, eight-dimensional vectors, four-character context and nine-character vocabulary. Autodiff and Adam are real; the corpus is deliberately tiny.                                             |
| Dimensions   | Projections, slices and feature coordinates; the displayed projection is not the higher-dimensional object itself.                                                                                             |
| Pendulum     | Nonlinear equation integrated with RK4. The displayed analytical period is a small-angle approximation.                                                                                                        |
| Elevators    | Fixed passengers and arrivals, deterministic policies and identity-preserving states. No optimality claim or manufacturer controller.                                                                          |
| Traffic      | Deterministic IDM on a 500 m ring; no overtaking, junctions or heterogeneous drivers. Headway is not an explicit reaction delay.                                                                               |

## Publishing

`pnpm build` writes `dist/`. `pnpm build:preview` writes `dist-preview/` with noindex response headers. Both retain production canonical URLs. CI uses committed narration and needs no speech credentials; the MP3s are Git LFS objects, cached in Actions by their id list. A cache miss requires downloading the missing objects even when recordings have not changed. The main-branch deployment downloads the verified production artifact without rebuilding it. See [deployment and rollback](deployment.md).
