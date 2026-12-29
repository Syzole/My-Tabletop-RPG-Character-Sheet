# Storage Architecture Design

Status: proposed, not implemented. This is the plan future agents should build against.

## Intent

Give the app durable users and characters behind a small, versioned API so the sheet survives refresh, can be edited offline, and can later serve a mobile app, DM edits, and campaign linking. Start with storage and a temporary dev user; add real auth later without reshaping stored data.

## Goals

- Store `User` and `Character` data in Postgres via Drizzle, with each `Character` kept as one JSONB document plus queryable summary columns.
- Serialize the current `Character` model losslessly, including its `Set` and `Map` fields, and version the stored shape.
- Put all reads/writes behind a repository boundary that can be backed by Postgres in the app and an in-memory store in tests.
- Expose a versioned REST API (`/api/v1`) whose write path is server-applied commands (idempotent, revision-bumping), not whole-document overwrites.
- Resolve `actorId` from one auth seam so the dev user can be swapped for real sessions or bearer tokens later.
- Support offline use with an IndexedDB cache and queued commands on the client; Postgres stays server-side.
- Leave clean seams for `character_access` (DM/player roles), campaigns, mobile clients, and realtime.

## Non-goals

- Moving game catalogs (classes, spells, species, items, feats, backgrounds) into the database. They stay in app code/`src/private-assets`; only user-owned data is persisted.
- Building real login, the mobile app, campaigns, or realtime sync in the storage slice.
- Normalizing features, skills, proficiencies, or inventory into relational tables.
- Whole-document PUT/PATCH for existing characters, CRDTs, or automatic multi-device merge.
- Redis, distributed server caching, or a dedicated sync engine (PowerSync/ElectricSQL/PGlite) up front.

## Current state

- Next.js `16.4.5`, React 19, Zustand, Vitest. No DB, auth, API routes, `fetch`, or client persistence exist yet.
- `src/stores/CharacterStore.ts` holds one in-memory `Character`; `/` is the mock list, `/mock/[slug]` renders a mock sheet, `/create` builds a character into the store.
- `Character` (`src/types/character.ts`) is a nested object graph. `Set`/`Map` appear in:
  - `proficiencies` (`armor`, `weapons`, `tools`, `languages`: `Set`)
  - `background.proficiencies` (`languages`: `Map<string, number>`, `tools`: `Set`)
  - `race.languages` (`Set`), and nested `species.subspecies`/choice data
  - features on the character (`selection?: Set<string>`) in `race`, `features`, `backgroundFeatures`, `feats`, and item `grantsFeatures`
  - items (`properties`, `resistances`, `immunities`, `vulnerabilities`: `Set`; `containedItems?: Set<Item>`; recursive items)
- Some helpers are store-coupled (`saveFeature`/charge helpers in `src/utils/feature.ts`; older spell helpers); server code must not import Zustand.

## Decisions

1. **Postgres + Drizzle with JSONB for the character document.** Use JSONB for the whole character, not normalized child tables. Add relational columns only for listing/filtering/identity/concurrency. SQL still gives ownership foreign keys, transactions, and row locking that MongoDB/Firestore would require app code to reproduce.
2. **REST `/api/v1` as the client contract.** Web and mobile use the same API. Use route handlers on Next; server components may call the server service directly for reads, but all writes go through the command service so access checks, validation, idempotency, and events cannot be bypassed.
3. **Commands, not document overwrites.** Every interaction after creation is a semantic server command (`cast-spell`, `use-feature`, `update-hit-points`, `add-item`, `update-stat`, ...). Each command has a stable idempotency key and bumps `revision`.
4. **Dev user first.** `getCurrentUserId()` returns a seeded fixed dev user until real auth is wired. Repository methods take `actorId`; the API never accepts a user ID from the client.
5. **One explicit codec at the storage/API boundary.** Generic tagged JSON encoding handles `Set`/`Map` anywhere in the graph; decode fails loudly on unknown shapes. `schema_version` migrations run as pure functions before decode.
6. **No server-side character caching initially.** Zustand is the hot client copy; Postgres primary-key reads are cheap. Add Next `use cache` with tags only when measured, with explicit invalidation rules (see Caching).
7. **Offline is a client layer, added after online persistence works.** IndexedDB stores cached character records and an outbox of commands; Postgres stays the source of truth.

## Architecture overview

```
React sheet / mobile app
        │  reads + queued commands (JSON over /api/v1)
        ▼
Next route handlers / server service
  auth seam: getCurrentUserId() ──▶ dev user now, session/token later
  validate command ──▶ CharacterRepository (actor scope)
                          │
                          ├─ PostgresCharacterRepository ──▶ Drizzle ──▶ Postgres (JSONB)
                          └─ MemoryCharacterRepository (tests)
        │
        └─ pure command reducer + pure rule helpers in src/utils (shared later with mobile)
```

- `src/server/` owns DB, auth seam, repositories, command application, and API handlers. It must not import Zustand or React.
- `src/utils/` and `src/types/` stay framework-free pure domain code. Shared rules and the codec belong here so a mobile app can reuse them later without extracting a monorepo yet.
- In the browser, `CharacterStore` is the open-character hot copy; IndexedDB (later) is the offline copy.

## Data model

### Tables (first migration)

Use `uuid` primary keys and `timestamptz` timestamps.

**`users`**
- `id uuid pk default gen_random_uuid()`
- `email text unique` (nullable until auth; dev user can use a local placeholder)
- `name text not null`
- `created_at`, `updated_at`

**`characters`**
- `id uuid pk default gen_random_uuid()`
- `owner_id uuid not null references users(id) on delete cascade`
- `name text not null`
- `level integer not null`
- `summary text not null` — picker display text (species + classes, e.g. `High Elf Rogue 3 (Assassin)`)
- `schema_version integer not null` — character document version, independent of DB migrations
- `revision integer not null default 1`
- `data jsonb not null` — encoded `Character` document
- `created_at`, `updated_at`
- `updated_by uuid references users(id)` — actor of latest write (matters once DMs edit)
- index on `(owner_id, updated_at desc)` for the picker

`name`, `level`, `summary` are denormalized list projections rebuilt from the decoded character on every write. They are never read for rules; `data` is the source of truth.

**`character_events`** (add with the command path)
- `id uuid pk default gen_random_uuid()`
- `character_id uuid not null references characters(id) on delete cascade`
- `actor_id uuid not null references users(id)`
- `type text not null` — command type
- `payload jsonb not null` — command payload
- `idempotency_key text not null`
- `result_revision integer not null`
- `created_at`
- unique `(character_id, idempotency_key)`
- index on `(character_id, created_at)`

Events provide the idempotency ledger now and audit/realtime history later; insert the event in the same transaction as the character update.

### Future tables (do not create yet)

- `character_access` — `(character_id, user_id, role, granted_by, created_at)`; roles like `editor`/`viewer`. Owner stays `characters.owner_id`; phase 1 access checks only compare `owner_id = actorId`.
- `campaigns`, `campaign_members` (`dm`/`player`), `campaign_characters` — added when campaign linking is built.
- `character_events` is the seed for revision polling/SSE later; no separate realtime table needed without a concrete requirement.

### DB setup

- Dependencies: `drizzle-orm`, a Postgres driver (`pg` or `postgres`; keep it isolated in the client module), dev `drizzle-kit`. Add `db:generate` and `db:migrate` scripts; commit generated SQL migrations.
- One pooled client singleton per server process using `DATABASE_URL`. Swap the driver for a host-specific one (Neon/Supabase) without changing schema or repository contract.
- DB migrations are Drizzle SQL files; character document migrations are code (below). Never edit an applied SQL migration.

## Character codec and schema evolution

Put shared pure code under `src/utils` so server and offline client use the same implementation:

- `encodeCharacter(character): EncodedCharacter` / `decodeCharacter(raw): Character` (or a generic `encodeValue`/`decodeValue` pair with character wrappers).
- Tagged JSON format, recursive so new nested fields work automatically:
  - `Set` → `{ "$type": "Set", "values": [...] }`
  - `Map` → `{ "$type": "Map", "entries": [[key, value], ...] }`
  - Plain object that itself contains a `$type` key → wrapped/tagged to avoid ambiguity.
  - JSON primitives/arrays/plain objects encode normally. JSON drops `undefined`, which is acceptable for optional fields (absent === undefined).
- Decoder throws on unknown `$type` values and on malformed set/map containers. Do not silently coerce; a codec failure on load should be visible, not return a half-character.
- Only currently present types need tags. Adding `Date`/`BigInt` later requires a new tag plus `schema_version` bump; old rows stay readable.
- `schema_version` starts at `1`. Pure migrations in `src/utils/characterMigrations.ts` run sequentially on the raw document before decode. Migrate on read (and write back lazily on the next command), or with a batch script if a migration is expensive. Keep old fixtures in `test/` for migration tests.
- Tests must round-trip every entry in `MOCK_CHARACTERS` with deep equality (including `Set`/`Map` instances, nested `containedItems`, feature `selection`, background language maps), and cover unknown tags/malformed data.

## Server layer, commands, and API

### Repository contract

```ts
type CharacterRecord = {
  id: string;
  ownerId: string;
  name: string;
  level: number;
  summary: string;
  schemaVersion: number;
  revision: number;
  character: Character; // decoded
  createdAt: Date;
  updatedAt: Date;
};

interface CharacterRepository {
  listForUser(actorId: string): Promise<CharacterSummary[]>;
  get(actorId: string, characterId: string): Promise<CharacterRecord | null>;
  create(actorId: string, character: Character): Promise<CharacterRecord>;
  applyCommand(actorId: string, input: {
    characterId: string;
    command: CharacterCommand;
    idempotencyKey: string;
    expectedRevision?: number;
  }): Promise<{ record: CharacterRecord; duplicate: boolean }>;
  delete(actorId: string, characterId: string): Promise<boolean>;
}
```

- Implementations: `DrizzleCharacterRepository` and `MemoryCharacterRepository` (tests). Both enforce the same actor ownership check. Unauthorized/missing rows return `null` (API maps to 404 so IDs are not leaked) or throw a typed access/domain error for commands.
- `applyCommand` in a transaction:
  1. If `(character_id, idempotency_key)` already exists in `character_events`, return the current record with `duplicate: true` without re-applying.
  2. Lock and load the character row (`SELECT ... FOR UPDATE`).
  3. If `expectedRevision` was supplied and differs, return a `revision_conflict` error with the current record/revision.
  4. Decode/migrate, run the pure command reducer `applyCharacterCommand(character, command)` → new character. Reducer failures are typed domain errors (e.g., no spell slots left) and change nothing.
  5. Encode at current `schema_version`, update `data`, list columns, `revision = revision + 1`, `updated_at`, `updated_by`.
  6. Insert the event with the idempotency key; commit. Return the new record.
- Commands are semantic and normally applied to the latest state, so two offline edits to different aspects both survive. `expectedRevision` is optional strictness for callers that want stale-UI rejection (e.g., create/level-up screens); same-field overwrites are last-command-wins.

### Command model

- Shared command types + pure reducer in `src/utils/characterCommands.ts`; the client uses the same reducer for optimistic offline updates.
- Initial command set should cover interactive sheet changes by feature area: profile/details, base stat, HP/temp HP/death saves, hit dice, currency/inventory (add/remove/update item), spell casting/slot restore/rests, feature charge use/restore/recharge, level-up, and skills/proficiencies. Add a command when a new interaction needs persistence; do not add a generic full-document save fallback.
- Where existing helpers are store-coupled (charge helpers in `src/utils/feature.ts`, old spell helpers), extract pure `(Character, args) => Character` functions and make the Zustand wrappers call those. The reducer must not touch React/Zustand and must follow existing mutation rules (e.g., `updateFeatureInSources` for owned feature instances, cloned catalog entries).
- Validation: validate request envelope and command payload at the API boundary (e.g., Zod or equivalent small schema library); enforce basic character invariants on create. Reject unknown command types and unknown fields.

### REST API (`/api/v1`)

All responses JSON; character documents travel as encoded (`$type`) values and are decoded with the shared codec.

- `GET /api/v1/characters` → `{ characters: CharacterSummary[] }`
- `POST /api/v1/characters` → body `{ character: EncodedCharacter }`; creates the actor's character, returns `201 { character: EncodedRecord }`
- `GET /api/v1/characters/:id` → `{ character: EncodedRecord }` or 404
- `DELETE /api/v1/characters/:id` → `204` or 404
- `POST /api/v1/characters/:id/commands` → body `{ command, idempotencyKey, expectedRevision? }`; returns `{ character: EncodedRecord, duplicate?: true }`
- Error shape: `{ error: { code, message, details? } }` with 400 validation, 404 missing/not visible, 409 revision/domain conflict, 401/403 once real auth exists.
- Generate `idempotencyKey` when the user action is created (UUID), not per retry. Mobile clients implement the same envelope and codec; `/api/v1` is additive, breaking changes bump the prefix.
- No `PUT`/`PATCH` for character documents. Creation/import accepts a full initial character; every later mutation is a command.
- Web saves use the command endpoint. The sheet should surface `Saving / Saved / Save failed` and keep the last good revision.

## Auth seam

`src/server/auth.ts` exports `getCurrentUserId(): Promise<string>` (and later an actor/session helper). Until real auth:

- Return a fixed dev user UUID (e.g., `00000000-0000-0000-0000-000000000001`); ensure the `users` row exists with an idempotent `ensureDevUser()` / `db:seed` step so foreign keys work on a fresh DB.
- Tests always pass an explicit actor ID to the repository, never rely on the dev helper.

Later, swap `getCurrentUserId()` for session cookies (web) and bearer token verification (mobile), mapping the authenticated identity to `users.id`. Schema, repository, commands, and API do not change. Authorization stays in the server repository/service, never in client checks.

## Caching

Layered, with correctness first:

- **Browser hot state:** Zustand holds the open character. Command responses return the authoritative record/revision and replace local state.
- **HTTP:** character endpoints send `Cache-Control: private, no-store`; do not rely on browser HTTP caching for mutable character data. The revision is carried in the record for conflict checks.
- **Server (deferred):** start with uncached Postgres reads. Primary-key reads and an indexed owner list are cheap at this app's scale. If measurements justify Next server caching:
  - Enable `cacheComponents: true` (and explicit `partialPrefetching: true`) in `next.config.ts` as a separate change; check the installed Next 16 docs because defaults differ from older versions.
  - Wrap only read helpers with `'use cache'`; pass `actorId`/`characterId` as arguments and read cookies/session outside the cached scope.
  - Tag with `user:{actorId}:characters` and `character:{characterId}`.
  - Invalidate immediately after writes with `revalidateTag(tag, { expire: 0 })` from route handlers (or `updateTag(tag)` inside Server Actions only). `revalidateTag(tag, "max")` serves stale data while revalidating and is wrong for post-write reads unless the command response is the only thing the UI uses.
  - On multi-instance/serverless deployments, configure Next's distributed cache handler (or skip server caching) so invalidation reaches other instances.
- **Redis:** not needed until measurements show repeated expensive reads or cross-instance coordination without a host cache. Do not add it preemptively.
- Never cache secrets/authorization decisions separately from actor-scoped queries. Authenticated data is always per-actor and `no-store` over HTTP.

## Offline support (phase 4)

Client-only layer, added after online persistence is stable:

- **IndexedDB stores** (e.g., DB `dnd-sheet`): `characters` keyed by character ID (record + owner ID + revision + `schemaVersion`), `outbox` with auto-increment sequence and `{ characterId, command, idempotencyKey, createdAt, expectedRevision? }`, and `meta` for active user/sync state.
- **Open flow:** load cached character immediately, then fetch server record if online. Apply pending outbox commands on top of the server record locally (same pure reducer) for optimistic display.
- **Write flow:** apply command locally (Zustand + IndexedDB), append to outbox with a fresh idempotency key, update UI state (`Offline`/`Offline · N pending`), and drain when online.
- **Drain flow:** per-character single-flight (Web Locks `navigator.locks` keyed by character ID; BroadcastChannel/storage event so other tabs refresh); send outbox commands in order. On success, remove the entry and replace local record with the response (if response revision is newer). Retries reuse the same idempotency key, so the server applies the command once.
- **Conflicts/errors:** a revision/domain error (e.g., action no longer valid against latest state) pauses that character's queue and shows a conflict/error state with server state; do not drop the command silently. A network failure leaves the queue intact and retries later (online event, next open, manual retry).
- **Security/privacy:** IndexedDB is unencrypted and persists across sessions on a shared device. Key caches by user, wipe that user's cached characters/outbox on logout, and never expose another user's records after an auth change.
- No PowerSync/ElectricSQL/PGlite unless this queue proves insufficient (e.g., large multi-device offline editing or automatic merging requirements). Do not add a sync library now.

## Mobile, DM, campaigns seams

- **Mobile:** calls `/api/v1` with bearer tokens later; uses the same command envelope and tagged JSON codec (small spec, document it in code). Pure rules/types/codec in `src/utils`/`src/types` stay free of Next/React/Zustand so they can be shared or copied into a mobile package later. Do not extract a monorepo today.
- **DM edits:** every change is a command with an actor ID, so DM edits are the same write path. When sharing arrives, add `character_access`/campaign tables and an access helper (`canEditCharacter(actorId, character)`), update repository checks, and include DM-edited characters in `listForUser`. Events already record `actor_id`/`type`/`payload`.
- **Campaign linking:** add tables and routes later; characters remain standalone documents (a character can be untouched by campaign features until linked). Realtime can poll by `revision` or stream `character_events`/SSE later; no schema rework needed.

## File layout (target)

```
src/server/
  db/client.ts                 # Drizzle + pooled driver singleton
  db/schema.ts                 # users, characters, (events)
  auth.ts                      # getCurrentUserId(), dev user now
  characters/repository.ts     # types + CharacterRepository interface
  characters/drizzleRepository.ts
  characters/memoryRepository.ts
  characters/commands.ts       # server applyCommand error mapping if not in reducer
src/utils/
  characterCodec.ts            # tagged encode/decode
  characterMigrations.ts       # schema_version migrations
  characterCommands.ts         # command types + pure reducer
src/app/api/v1/characters/...  # route handlers
src/lib/apiClient.ts           # web fetch wrapper (later)
test/characterCodec.test.ts
test/characterCommands.test.ts
test/characterRepository.test.ts
```

Keep DB/auth deps out of `src/utils`; keep Next/React out of shared domain code.

## Phased implementation

1. **Storage core (no UI change).** Add Drizzle/pg deps, env config, `users`/`characters` schema + SQL migration, db scripts, dev-user helper, codec + migrations, repository interface, Drizzle + memory repositories, tests round-tripping all mocks and contract tests (memory always; Postgres integration via env or CI service). Acceptance: migration applies to a fresh Postgres, `npm test` passes, Drizzle repo list/get/create/delete works with dev user scope.
2. **Commands + API.** Add `character_events`, pure command reducer with an initial command set (HP, stats, spell slots/cast/rest, feature charges, items/currency, profile, level-up), validation, idempotency/concurrency handling, `/api/v1` routes, API tests. Acceptance: create/list/get/delete work; duplicate idempotency key applies once; concurrent commands serialize and increment revision; stale `expectedRevision` returns 409; unauthorized actor gets 404/403.
3. **Web persistence.** Replace root mock picker with user character picker (keep `/mock/[slug]` demos), add character route loading via API into Zustand, create saves via API, migrate sheet edits to commands, add save/error state. Acceptance: refresh preserves character and edits; no write path mutates a character outside commands.
4. **Offline.** IndexedDB cache + outbox + sync worker + indicators + conflict UI + multi-tab protection + logout wipe. Acceptance: offline commands queue, replay without duplicates after reconnect, server changes reconcile, failed commands surface.
5. **Auth, mobile, DM/campaigns.** Swap `getCurrentUserId()` for real sessions/tokens, add auth UI, bearer auth for mobile, `character_access`/campaign tables and routes, shared package only if needed. Acceptance: per-user data isolation and DM edit path verified.

Phases 1–2 are the storage slice; do not start offline or auth before commands/API are solid.

## Testing and verification

- Vitest (`test/*.test.ts`): codec round-trip for all `MOCK_CHARACTERS` (deep equality, Set/Map identity/contents), malformed/unknown tag cases, migration chain old→current, pure command reducer success/error cases.
- Repository contract tests run against `MemoryCharacterRepository` in unit tests; run the same contract against Postgres when `TEST_DATABASE_URL` is set (CI service or local Docker; PGlite is acceptable as an optional dev dependency if hermetic tests are preferred, but keep the contract DB-agnostic).
- API route tests (or integration script) cover auth scoping, validation, idempotency replay, revision conflicts, and event writing.
- Offline sync tests use a fake fetch/IDB layer to verify retry with same key and queue pause on conflict.
- Run `npm test`; DB-backed checks also need `npm run db:migrate` against the test DB. Keep `/mock` pages usable through the UI migration so regression checks still have fixtures.

## Risks and invariants

- **Codec drift:** every new non-JSON field type requires a tag + schema version bump. Generic recursive encode catches nested sets/maps automatically; tests must round-trip real mocks, and unknown tags must throw.
- **No catalog references persisted:** character features/items are cloned copies, so catalog updates do not retroactively change existing saved characters. Accept this initially; if upgrades are wanted, they must be explicit commands/migrations.
- **Never trust client fields:** `actorId` comes only from the auth seam; ownership/role checks live in the repository/service. Client-provided `owner_id`, `revision`, or `schema_version` are ignored/rejected.
- **Atomicity:** command update + revision bump + event insert happen in one transaction with row lock; never read-modify-write a character outside that transaction.
- **Zustand coupling:** server/reducer code must not import store helpers. Extract pure functions when touching helpers like `utils/feature.ts` charge code; existing `castSpell` is pure and copy-based.
- **Denormalized columns:** `name`/`level`/`summary` are derived; rebuild on every write and never use them for rule math.
- **Offline stale state:** semantic commands reduce loss, but absolute assignments (set HP/stat) are last-command-wins; surface conflicts and avoid whole-document overwrites.
- **Next 16 caching behavior:** cache invalidation APIs/defaults differ from older versions; re-read `node_modules/next/dist/docs/` before enabling Cache Components or changing cache config.

## Decisions left to the builder

- Postgres driver (`pg` vs `postgres`), local DB setup (Docker vs hosted), and whether Postgres contract tests use Docker/CI or PGlite.
- Initial command list/cutover order and validation library (Zod or a small hand-written validator), while keeping commands typed and envelope-compatible.
- Whether a duplicate idempotency-key response returns the current record (recommended) or a stored original; client must treat newer revision as authoritative.
- UI route/design for the picker and save indicator; keeping `/mock/[slug]` read-only is fine.
- Exact auth provider and mobile stack; neither changes the schema/codec/API decisions above.
