# Creative Game Engine — Creative Lab™

## 1. Architecture

Creative Lab™ implements a central game registry and lifecycle shell inside the Student Application (`student-application/`), managed dynamically from the Admin Website (`admin/`):
- **Registry:** `student-application/src/lib/game-engine/registry.ts` (`GAME_REGISTRY`)
- **Lifecycle Shell:** `student-application/src/components/games/GameEngineShell.tsx` (handles timers, proper step-back navigation across all 13+ games, and level-to-level continuation)
- **Server-Side Scoring Engine:** `student-application/src/lib/game-engine/scoring.ts` (`scoreGameAttemptServerSide`)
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
| 9 | `kern-master` | Kern Master | 30 multi-level wordmarks (10 per level), direct drag kerning, `Done` score reveal, locked edit until `Reset Word`, sequential unlock | Auto |
| 10 | `foney-font` | Foney Font | Spot authentic studio wordmarks vs subtly distorted font imposters | Auto |
| 11 | `cant-unsee-ui` | Can't Unsee UI | Side-by-side UI component inspection catching padding, contrast, & radius craft | Auto |
| 12 | `optical-hex-eye` | Optical Center & Hex Eye | Geometric optical centering judgement & hexadecimal swatch matching | Auto |
| 13 | `pen-master` | Pen Tool Master | Real-time Photoshop-style SVG Bézier craft game across 60 stages (`Beginner`, `Intermediate`, `Advanced`) | Auto |

## 3. Pen Tool Master (`pen-master`) Architecture

- **Level Data & Curve Math (`student-application/src/lib/game-engine/bezier-levels.ts`):** Defines `BEZIER_LEVELS` (`20` Beginner, `20` Intermediate, `20` Advanced = `60` total stages), cubic Bézier curve sampling (`evaluateBezierDrawing`), 45° angle snapping (`snapAngle45`), and pre-start 1.5x Auto-Guide Demo (`computeBezierDemoFrame`).
- **Unified Vector Studio Canvas (`PenToolGame.tsx`, `PenDemoOverlay.tsx`):** Clean dark studio grid across Beginner, Intermediate, and Advanced with live `Shift`/`Alt`/`Ctrl` Photoshop cursors and proportional fullscreen scaling.

## 4. Adding Custom Games Without Source Code Edits

1. Sign in to the **Admin Website** (`http://localhost:3001/admin/games`).
2. Fill out the **Register New Game** form (title, slug, category, base XP, instructions).
3. Students immediately see the new game in the **Student Application** (`http://localhost:3000/student/games`) and play via `DynamicActivityRenderer`.
