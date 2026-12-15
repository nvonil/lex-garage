# LexGarage

Full-stack app for Lexus owners to share car builds and their mod lists.
Live: https://lex-garage.vercel.app

## Stack
Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, Prisma 7 + PostgreSQL, Vercel Blob, Vitest

## Commands
- `npm run dev` — start the dev server
- `npm test` — run Vitest tests
- `npm run lint` — run ESLint
- `npx prisma migrate dev` — create/apply a local migration

## Project docs
- Workflow, git, and code conventions: @docs/PROJECT-WORKFLOW.md
- Product requirements and progress: `docs/PRD.md` (read before planning a new feature)

## Rules for Claude
- Never run git commit, push, merge, or rebase, or open PRs. I review and commit everything myself.
- Never run migrations against production or edit `.env` files.
- Work in small steps: one feature, route, or fix at a time.
- I'm learning this stack. After each change, explain what changed and why in plain language.
- When debugging, point me to the problem first before giving a fix.
- After each step, suggest a commit message that follows the conventions in PROJECT-WORKFLOW.md.