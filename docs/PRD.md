# Lexus Build & Mod Tracker — Product Requirements Document

## 1. Goals

**Why:** Lexus build info is scattered across TikTok comments. No dedicated place to document builds or find part info.

**Who:** Lexus owners who mod their cars — whether actively building (posting) or looking for ideas (browsing), often both.

**Value:** One place where a build and its mod list live together, so sharing progress and discovering parts happen in the same post.

## 2. User Stories

**Story 1 — Signed-in owner (posting)**
As a signed-in Lexus owner, I want to post my car build (model, year, color, etc.) and list the modifications I have done (category, brand, cost, etc.) so that I can document my progress.

**Story 1a — Signed-in owner (managing)**
As a signed-in Lexus owner, I want to edit or delete my posted builds and view a list of them so that I can keep my content accurate and easily find it again.

**Story 2 — Guest (browsing)**
As a guest (not signed in), I want to browse a grid of Lexus builds so that I can enjoy and get inspiration.

**Story 2a — Guest (viewing details)**
As a guest (not signed in), I want to click into a build and see its relevant details (car info + mod list) so that I can learn more about it.

**Story 3 — Sign up**
As a new user, I want to create an account (e.g., email, username, password) so that I can post and manage my own builds.

**Story 4 — Log in / Log out**
As a returning user, I want to log in and log out of my account so that I can securely access my posting privileges.

**Story 5 — Guest restriction**
As a guest (not signed in), when I try to do something that requires an account (e.g., post a build, edit a build), I want to be prompted to sign up or log in so that I understand why the action was blocked and can proceed if I choose to.

## 3. Data Models

### USER
| Field | Type | Notes |
|---|---|---|
| userID | UUID | Primary key (unique ID) |
| email | String | |
| username | String | |
| password | String | Hashed, never stored in plain text |

**USER → CAR** and **USER → SESSION** (one-to-many each, both cascade on delete)

### CAR
| Field | Type | Notes |
|---|---|---|
| carID | UUID | Primary key |
| userID | UUID | Foreign key → links back to USER (cascade delete) |
| model | String | |
| year | String | |
| color | String | |
| datePosted | Date | |

**CAR → MOD** and **CAR → PHOTO** (one-to-many each, both cascade on delete)

### MOD
| Field | Type | Notes |
|---|---|---|
| modID | UUID | Primary key |
| carID | UUID | Foreign key → links back to CAR (cascade delete) |
| category | String | |
| brand | String | |
| name | String | |
| cost | Decimal | |
| url | String | Optional |

### PHOTO
| Field | Type | Notes |
|---|---|---|
| photoID | UUID | Primary key |
| carID | UUID | Foreign key → links back to CAR (cascade delete) |
| imageURL | String | Points to file in external storage (Vercel Blob), not stored in Postgres directly |

### SESSION
| Field | Type | Notes |
|---|---|---|
| sessionID | UUID | Primary key |
| userID | UUID | Foreign key → links back to USER (cascade delete) |
| expiresAt | DateTime | Session expiration timestamp |

*Added during Authentication (step 3) to back server-side sessions — not part of the original data model list but core to how login works.*

## 4. MVP (Minimum Viable Product)

All shipped and live in production:

- ✅ Sign up
- ✅ Log in / log out
- ✅ Post a build (with mods + photos)
- ✅ Browse the grid
- ✅ View a build's details
- ✅ Edit/delete your own builds
- ✅ Guest-gets-prompted flow

*(Search/filtering and any features not covered above — likes, comments, follows, etc. — are still deferred to later.)*

### Beyond MVP (added during Iteration 1)
- Modal-based create/edit/delete flows, replacing full-page forms for cars, mods, and photos
- Photo gallery with swipe/arrow navigation on mobile, thumbnail strip on desktop
- Homepage hero carousel with auto-advancing photos and progress indicators
- Full mobile-responsive layout across every page
- Reusable styled delete-confirmation modal, replacing the browser's native `window.confirm()`

## 5. Architecture & Core Components

### Tech Stack
- **Next.js** — React framework. Handles both frontend (pages/UI) and backend (API routes/server actions) in one project. A separate Node.js server is not needed.
- **Tailwind CSS** — utility classes for styling directly in JSX, plus a custom design-token system (colors, shared component classes) defined in `globals.css`. See `PROJECT-WORKFLOW.md` for the established conventions.
- **PostgreSQL** — relational database. Stores the data models as related tables.
- **Prisma 7** — Object-Relational Mapper (ORM), using the `@prisma/adapter-pg` driver adapter pattern with a custom generated-client output path.
- **Vercel** — hosting and deployment. Production has its own Postgres database and Blob storage, separate from the local dev environment.

### Authentication (built in-house, for learning)
- Never store plain-text passwords — hash them with a library like bcrypt.
- Sessions (server remembers you, browser holds a small ID) vs. JWTs (browser holds a signed token) — sessions are simpler to start with.
- Keep secrets (DB passwords, signing keys) in a `.env` file — never in code, never pushed to GitHub.
- Login cookies should be `httpOnly` and `secure`.

### Photo Storage
- Do not store image files in Postgres — store them in a separate storage service. Save just the URL in the Photo table's `imageURL` field.
- Using **Vercel Blob Storage** — free tier includes 1GB storage, enough for a small user base.
- Uploads validate file type (JPEG/PNG/WebP only) and enforce a 5MB size limit, checked both client- and server-side.

## 6. Development Process

1. **Project Skeleton** — folders, dev environment, git — ✅ complete
2. **Database Setup + Data Models** — Postgres connection, Prisma schema, migrations — ✅ complete
3. **Authentication** — ✅ complete
4. **Backend Routes/API Endpoints** — post a build, add mods, upload photos, edit/delete, etc. — ✅ complete
5. **Frontend Interface + Connecting to Backend** — pages, components, wiring everything up to the routes built — ✅ complete
6. **Deployment** — hosting the app so it's reachable outside localhost — ✅ complete
7. **Iteration** — ongoing, repeating phase; polish, refine, and add scope beyond the original MVP. Each batch of related work gets its own numbered PR rather than being one continuous step.

### Completed iterations
- **Iteration 1** (PR `06`) — UI Redesign & Responsive Design: custom design system, modal-based create/edit/delete flows, photo gallery, full responsive pass, component reorganization into feature-based folders
- **Iteration 2** (PR `07`, in progress) — Testing & CI
