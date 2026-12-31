# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Open decision:** the primary user is still being chosen between two options — (1) the author and their D&D group using it as a personal campaign tool, or (2) any D&D 5e player using it as a public character sheet. Outside contributions are explicitly welcome (open-source project).

## Product Purpose

A digital character sheet for Dungeons & Dragons 5th Edition (5e). It exists so a player can manage a character both during live table play and while building and leveling characters between sessions. Success means it does both jobs well, equally.

## Positioning

An open-source, rules-driven D&D 5e character sheet that covers live play and character building/leveling in one app, with game data drawn from 5etools JSON (PHB 5e scope).

## Operating Context

Used in a web browser by D&D 5e players: at the table during sessions (tracking HP, resources, rolls, inventory, features) and between sessions (creating characters, leveling up, resting, managing feats and spells). The current app runs locally with browser `localStorage` saved characters, an in-memory demo mode, and a placeholder dev login. Contributors work in a Next.js App Router + React + TypeScript + Zustand + Tailwind/DaisyUI codebase with Vitest tests.

## Capabilities and Constraints

- **Confirmed scope:** D&D 5e with PHB content; raw game data is pulled from 5etools JSON in `src/private-assets/sources/` (a git submodule) and generated into app-side files. Raw sources are read-only; generated data is not hand-edited.
- **Confirmed commitments:** the project is open source and welcomes contributions.
- **Current capabilities (from code):** character creation with a live preview; sheet with ability scores, skills, saves, HP, AC, currency, alignment, and tabs for Actions, Spells, Inventory, and Features; dice rolls with a roll log and Lucky; short/long rest; Extra Feats; guided single-class level-up; saved characters per local dev user plus demo mock characters at `/mock/[slug]`.
- **Current technical state:** single local dev user (`DEV_USER_ID`), no auth or server; browser `localStorage` persistence with an in-memory adapter for mocks. Server/Postgres/API/offline storage is planned, not built.
- **Known limitations:** multiclass UI and per-class scaling are not built; the create form offers only 4 hand-written backgrounds and does not yet expose subspecies/species picks or all 13 PHB backgrounds; no persistence across devices.
- **Terminology:** characters, species (formerly race), classes/subclasses, backgrounds, features, feats, spell slots, rests, levels.

## Brand Commitments

- Name: **My Tabletop RPG Character Sheet** (app metadata title).
- Open-source project; contributions via fork/PR are part of the identity.
- No visual identity, logo, palette, or voice has been confirmed.

## Evidence on Hand

- Repo docs: `README.md`, `AGENTS.md`, `DESIGN.md`, `AUDIT.md`, `TODO.md`.
- Real game data and demo content: `src/private-assets/sources/` (5etools JSON), generated catalogs under `src/constants/` and `src/classes/`, mock characters in `src/private-assets`.
- Tests: `test/*.test.ts` (Vitest) covering rule math, storage, commands, level-up, features, spells, and rests.
- No user research, testimonials, pricing, benchmarks, or deployment claims exist; do not fabricate them.

## Product Principles

1. Serve live table play and character building/leveling equally well.
2. Stay faithful to D&D 5e PHB rules, sourcing game data from 5etools JSON rather than hand-authoring rules.
3. Stay open source and easy to contribute to.
