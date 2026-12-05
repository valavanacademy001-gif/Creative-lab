# Changelog — Creative Lab™ by Valavan Academy

## [1.2.0] — 2026-12-04
### Changed
- **Split Into Two Standalone Websites + Zoho TrainerCentral LMS Integration:**
  - Separated codebase into standalone **Student Application Website** (`student-application/`, `http://localhost:3000`) and **Admin Website** (`admin/`, `http://localhost:3001`).
  - Removed the redundant Trainer Studio (`/trainer`) portal and docs, integrating single-click launch support (`/lms/launch`) from **Zoho TrainerCentral LMS**.
- **Kern Master Studio Upgrade:** Expanded to 30 wordmarks across Beginner / Intermediate / Advanced with full-screen studio canvas, direct pointer drag, `Done` -> `Score XX/100` reveal, locked post-Done edits until `Reset Word`, and Beginner-only pixel/lock guides.
- **Explore Games Fanned Card Deck:** Styled cards in the Home Bento palette with smooth Framer Motion fanned coverflow animation, viewport-locked vertical scroll, and mouse-wheel card navigation.
- **Unified Back Navigation:** Updated `GameEngineShell` across all games so clicking Back inside a play session steps cleanly back to the game's difficulty selection screen.

## [1.1.0] — 2026-12-04
### Added
- **Bento UI Overhaul & Navigation:** Unified views around `#F5F5F5` Bento cards with `#E7FA8C` Lime, `#F3834E` Coral, and `#FCE4D4` Peach highlights and sticky obsidian pill navigation rail.
- **4 Designer-Craft Games + 60-Stage Pen Tool Master (`pen-master`):** Built real-time Photoshop-style SVG Bézier trainer across 20 Beginner, 20 Intermediate, and 20 Advanced stages with 1.5x Auto-Guide Demo.

## [1.0.0] — 2026-12-03
### Added
- **Project Foundation, Schema, Auth, Missions, QR Check-In, Analytics, & AI Endpoints.**
