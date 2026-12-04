# Creative Game Engine — Creative Lab™

## 1. Architecture

Instead of hardcoding standalone pages per game, Creative Lab™ implements a central registry and lifecycle shell:
- **Registry:** `src/lib/game-engine/registry.ts` (`GAME_REGISTRY`)
- **Lifecycle Shell:** `src/components/games/GameEngineShell.tsx`
- **Server-Side Scoring Engine:** `src/lib/game-engine/scoring.ts` (`scoreGameAttemptServerSide`)
- **Database Tables:** `games`, `game_levels`, `game_questions`, `game_sessions`, `game_attempts`

Every game follows the standard lifecycle:
`not_started` -> `in_progress` -> `submitted` -> `evaluated` -> `completed`

## 2. Registered 13 Interactive Games

| # | Slug | Title | Core Interaction | Evaluation |
|---|---|---|---|---|
| 1 | `shape-master` | Shape Master | Random geometric shapes + HTML5 drawing canvas + concept title/explanation | Hybrid |
| 2 | `word-connect` | Word Connect | Random unrelated word pairs + creative angle + concept explanation | Auto |
| 3 | `visual-detective` | Visual Detective | Timed SVG scene viewing window -> scene hides -> visual memory quiz | Auto |
| 4 | `colour-quest` | Colour Quest | Emotion-to-colour, WCAG contrast, complement wheel, custom 3-swatch palette | Auto |
| 5 | `font-personality` | Font Personality | Live typography specimen comparison + communication scenario matching | Auto |
| 6 | `design-doctor` | Design Doctor | Flawed poster specimen + flaw checklist diagnosis + redesign prescription | Hybrid |
| 7 | `story-builder` | Story Builder | 3 reorderable visual story cards + narrative editor + optional Web Audio voice note | Hybrid |
| 8 | `pattern-breaker` | Pattern Breaker | Timed pattern completion puzzles + original pattern-breaking twist | Auto |
| 9 | `kern-master` | Kern Master | Optical display wordmark kerning slider studio (`WAVE`, `TYPE`, `BOLD`) | Auto |
| 10 | `foney-font` | Foney Font | Spot authentic studio wordmarks vs subtly distorted font imposters | Auto |
| 11 | `cant-unsee-ui` | Can't Unsee UI | Side-by-side UI component inspection catching padding, contrast, & radius craft | Auto |
| 12 | `optical-hex-eye` | Optical Center & Hex Eye | Geometric optical centering judgement & hexadecimal swatch matching | Auto |
| 13 | `pen-master` | Pen Tool Master | Real-time Photoshop-style SVG Bézier & person/object image cut-out trainer (60 stages) | Auto |

## 3. Pen Tool Master (`pen-master`) Architecture

- **Level Data & Curve Math (`src/lib/game-engine/bezier-levels.ts`):** Defines `BEZIER_LEVELS` (`20` Beginner, `20` Intermediate, `20` Advanced = `60` total stages), cubic Bézier curve sampling (`evaluateBezierDrawing`), 45° angle snapping (`snapAngle45`), and pre-start demo frame generation (`computeBezierDemoFrame`).
- **Level Organization:**
  - *Beginner (`beg-01`–`beg-20`):* Orthogonal lines, 45° diagonals, polygons, simple curves, circles, and pills.
  - *Intermediate (`int-01`–`int-20`):* Stages `01`–`12` product & tech object cut-outs, stages `13`–`20` portrait & bust person cut-outs.
  - *Advanced (`adv-01`–`adv-20`):* Stages `01`–`08` complex vehicles & instruments, stages `09`–`20` full-body action & editorial person cut-outs.
- **UI & Masking (`PenToolGame.tsx`, `PenDemoOverlay.tsx`, `PenCutoutLayer.tsx`):** Isolated 60fps 1.5x Auto-Guide Demo, live `Shift`/`Alt`/`Ctrl` Photoshop cursors, edge-to-edge full-bleed canvas, fullscreen mode, in-canvas circular telemetry rings, and live transparency checkerboard clip-path reveal upon stage mastery.

## 4. Adding Custom Games Without Source Code Edits

1. Sign in as **Admin** and navigate to `/admin/games`.
2. Fill out the **Register New Game** form (title, slug, category, base XP, instructions).
3. Students immediately see the game on `/student/games` and play it at `/student/games/<slug>` via `DynamicActivityRenderer`.
4. To add custom interactive mechanics in code later, create a component implementing `GameComponentProps` and add its `templateType` case to `GameEngineShell.tsx` and `scoreGameAttemptServerSide()`.
