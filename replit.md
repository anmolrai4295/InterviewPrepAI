# PrepAI — AI Interview Preparation Platform

A full-stack interview prep app where users practice questions, receive AI-powered feedback (score, strengths, improvements), and track progress across sessions.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Postgres connection string |
| `GROQ_API_KEY` | ✅ | Groq API key — get one free at console.groq.com |

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Groq (`llama-3.3-70b-versatile`) for interview feedback
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite + Tailwind + shadcn/ui
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/index.ts` — DB schema (source of truth)
- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/interview-prep/src/pages/` — React page components

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → React Query hooks + Zod schemas
- Session flow: backend returns pending questions as placeholder attempts (negative id) so frontend knows what to ask next without a separate endpoint
- AI feedback via Groq (free tier, no billing required) using `llama-3.3-70b-versatile` with `json_object` response format for reliable structured output

## Product

- **Question Bank** — browse 17 seeded interview questions by category and difficulty
- **Practice Sessions** — pick category/difficulty, answer 5 AI-selected questions
- **AI Feedback** — real-time score (0–100), strengths, and areas for improvement per answer
- **Session History** — review all past sessions and answers
- **Progress Tracking** — dashboard and stats page with per-category performance breakdown

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec changes before touching frontend hooks
- Run `pnpm run typecheck:libs` after changes to any `lib/*` package before leaf artifact checks

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
