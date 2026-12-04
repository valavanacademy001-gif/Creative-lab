# Creative Game Engine — Creative Lab™

## 1. Architecture

Instead of hardcoding standalone pages per game, Creative Lab™ implements a central registry and lifecycle shell:
- **Registry:** `src/lib/game-engine/registry.ts` (`GAME_REGISTRY`)
- **Lifecycle Shell:** `src/components/games/GameEngineShell.tsx`
- **Server-Side Scoring Engine:** `src/lib/game-engine/scoring.ts` (`scoreGameAttemptServerSide`)
- **Database Tables:** `games`, `game_levels`, `game_questions`, `game_sessions`, `game_attempts`

Every game follows the standard lifecycle:
`not_started` -> `in_progress` -> `submitted` -> `evaluated` -> `completed`

## 2. Initial 8 Games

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

## 3. Adding a 9th or 10th Game Without Source Code Edits

1. Sign in as **Admin** and navigate to `/admin/games`.
2. Fill out the **Register New Game** form (title, slug, category, base XP, instructions).
3. Students immediately see the game on `/student/games` and play it at `/student/games/<slug>` via `DynamicActivityRenderer`.
4. To add custom interactive mechanics in code later, create a component implementing `GameComponentProps` and add its `templateType` case to `GameEngineShell.tsx` and `scoreGameAttemptServerSide()`.
