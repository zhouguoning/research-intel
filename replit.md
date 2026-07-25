# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Investment Research Intelligence app — an AI-powered CIO briefing tool that takes a URL or article text and produces structured investment analysis via streaming GPT output.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI gpt-5.1 via `@workspace/integrations-openai-ai-server`
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui components

## Artifacts

### `research-intel` (React+Vite, path `/`)
Three-page app:
- `/` — Terminal: URL or text input → streaming AI CIO briefing
- `/history` — Archive: searchable list of past briefings with detail dialog
- `/stats` — Intelligence: dashboard with sentiment donut, asset class bars, theme bars

### `api-server` (Express, path `/api`)
Routes under `/api/research/`:
- `POST /fetch-url` — fetches and extracts text from a news URL
- `POST /analyze` — SSE stream of AI analysis (gpt-5.1), saves to DB after completion
- `GET /history` — paginated list with optional `search` param
- `GET /history/:id` — single item detail
- `DELETE /history/:id` — delete a briefing
- `GET /stats` — aggregate stats (total, sentiment, top asset classes, top themes)

## Database Schema

Table: `research`
- `id` UUID PK
- `input_mode` text (url|text)
- `source_url`, `source_title` text nullable
- `content_snippet` text (first 500 chars)
- `full_content` text
- `analysis` text (raw AI JSON response)
- `sentiment` text (bullish|bearish|neutral)
- `asset_classes` jsonb (string[])
- `themes` jsonb (string[])
- `created_at` timestamp

## Theme

Deep dark finance terminal: background `hsl(220 10% 4%)`, amber/gold primary `hsl(43 96% 56%)`, font-mono Space Mono/Menlo, radius 0.25rem.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
