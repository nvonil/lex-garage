# Project Workflow & Working Instructions

## How to approach this project
- Work through the project step by step, feature by feature — this keeps things manageable and not overwhelming.
- Each new chat covers one feature, one step from the Development Process in the PRD, or one themed iteration batch.
- Within each chat, give short, direct, easy-to-follow instructions — no overwhelming info dumps.
- Code is generated with Claude Code in small steps, then reviewed, tested, and committed manually.
- No prior experience with these technologies (Next.js, Tailwind, PostgreSQL, Prisma, auth). Explain and guide rather than assuming familiarity or directing as if something is already known — the goal is to learn thoroughly, not just get a working app.
- Debugging style: point toward what's wrong and let a fix be attempted first, rather than jumping straight to corrected code.

## Git workflow
- Each feature/step/iteration-batch gets its own branch (branch off of `main`), plain kebab-case, named for its content — not for its step number or the word "iteration" (e.g. `auth`, `backend-routes`, `frontend`, `testing-and-ci`).
- A themed branch can bundle several related pieces of work together — expected for Iteration batches, which group a few related items rather than splitting into one branch per tiny change.
- Follow basic PR procedure: open a pull request for the feature branch, review it, then merge into `main`.
- Commit iteratively throughout a session, grouped by logical feature — not one giant end-of-branch commit.

### PR numbering & titles
- Each chat/PR gets the next sequential number, matching the order work actually happened in.
- Steps 1–6 (Project Skeleton through Deployment) use plain step-name titles, e.g. `05: Frontend Interface, Connecting to Backend`.
- Iteration batches use the format `0N: Iteration X — <Theme>`, e.g. `06: Iteration 1 — UI Redesign & Responsive Design`, `07: Iteration 2 — Testing & CI`.
- The PR number (`0N`) counts every PR overall, sequentially; the iteration number (`X`) counts iteration batches specifically.

## Commit message conventions
- Lowercase.
- Start with a present-tense verb (e.g., add, fix, update, remove).
- Keep messages short and basic — no long descriptions.
- Must accurately describe only what actually changed in that commit — not what was intended, discussed, or reverted along the way.

**Examples:**
- `add user model`
- `fix login redirect bug`
- `update photo upload validation`
- `remove unused styles`

## Deployment (Vercel)
- Hosted on Vercel, connected to the GitHub repo.
- Pushing to `main` triggers a **production** deploy (the live site). Pushing to any other branch triggers a **preview** deploy at its own temporary URL — automatic on every push, nothing to configure per-branch.
- Build command runs `prisma generate` before `next build` (`package.json` → `"build": "prisma generate && next build"`) — required because the generated Prisma Client isn't committed to git, and Vercel's build starts from a clean checkout every time.
- **There are three separate databases** — different data in each, and nothing syncs between them automatically:

  | Database | Lives on | Used by | Picked up from |
  |---|---|---|---|
  | `lex_garage` (dev) | your Mac | `npm run dev` | `.env` |
  | `lex_garage_test` | your Mac | `npm test` | `.env.test` |
  | production | Vercel | the live site | Vercel's environment variables |

  Production also has its own Blob store, separate from local dev. Both local databases live on the same local Postgres server, so it must be running for either `npm run dev` or `npm test`. Every test wipes the tables it uses, so `.env.test` must only ever point at `lex_garage_test`.
- ⚠️ **New migrations must be applied to the test database too.** `npx prisma migrate dev` only updates `lex_garage`, so run this once after each new migration, or tests will fail on a missing table or column:
  ```bash
  DATABASE_URL="<lex_garage_test connection string from .env.test>" npx prisma migrate deploy
  ```
- ⚠️ **Manual step, easy to forget:** a new migration does **not** apply to production automatically on deploy. Run it by hand, once, pointed at production only:
  ```bash
  DATABASE_URL="<production connection string>" npx prisma migrate deploy
  ```
  Never edit the local `.env` file to do this — the inline prefix overrides the variable for that one command only, leaving local dev untouched.
- To inspect production data, same override trick with Prisma Studio:
  ```bash
  DATABASE_URL="<production connection string>" npx prisma studio
  ```

## Design system & component conventions (established during Iteration 1)
- **Color tokens** live in `globals.css`'s `@theme` block: `pearl` (near-white), `mist` (light gray), `slate` (gray), `charcoal` (near-black), `danger` (red, destructive actions). Always use these tokens (`bg-charcoal`, `text-slate`, etc.) — never Tailwind's default color classes (`bg-black`, `text-gray-500`) — to keep one consistent palette.
- **Shared component classes**, defined in `globals.css` via `@apply` under `@layer components` — reuse these instead of retyping the same utility strings:
  - `.button` / `.button-primary` / `.button-secondary` — base shape + color variants
  - `.badge` — year/color pill styling
  - `.card-interactive` — clickable grid card styling
  - `.modal-backdrop` — fixed, centered overlay for modals
  - `.input` — form field styling
  - `.title-primary` / `.title-secondary` / `.text-secondary` — text hierarchy
- **Component folder structure** is feature-based, not type-based: `components/layout/`, `components/home/`, `components/auth/`, `components/ui/`, `components/cars/` (with `mods/` and `photos/` subfolders). No separate `forms/`/`buttons/` folders — related pieces (a car's edit form and its delete button) stay together.
- **Component naming convention:** `Entity + Action + Type` — e.g. `CarCreateButton`, `ModListItem`, `PhotoGallery`. Named after the Prisma model, not the user-facing word (so "Build" in the UI still maps to `Car*` in code).
- **Overflow handling**, needed on any flex/grid child holding variable-length content (car names, mod descriptions, usernames): `min-w-0` (or `min-h-0` vertically) on every level of the chain so children are actually allowed to shrink; `truncate` + a matching `title={...}` attribute for single-line clipping with a hover tooltip; `shrink-0` on icons/buttons sitting alongside truncating text so they never get squeezed.
- **Modals:** most (car/mod/photo create, edit) use a two-state pattern — `isOpen` (DOM presence) + `isVisible` (opacity, via `requestAnimationFrame` on open and a matching `setTimeout` before unmount on close) for a fade/scale transition. `DeleteConfirmModal` (in `components/ui/`) is simpler — always mounted, driven directly by one `isOpen` boolean with `pointer-events-none` when closed — and is the single reusable component for every delete confirmation across the app. Don't reintroduce `window.confirm()`.
- **Responsive pattern:** mobile-first. Base classes (no prefix) target the smallest screens; `sm:`/`md:`/`lg:` prefixes layer on larger-screen overrides. `md:` (768px) is the common breakpoint for switching between stacked-mobile and side-by-side-desktop layouts (galleries, grids, modals).
