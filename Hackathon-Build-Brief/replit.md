# CropTrend AI

CropTrend AI helps growers and small traders review crop-market price history, manage records, and save cautious AI-assisted trend estimates.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required secrets: `GEMINI_API_KEY` and `SESSION_SECRET` (or optional `JWT_SECRET` override)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/croptrend-ai` — responsive React dashboard
- `artifacts/api-server/src/routes` — authentication, price, and prediction API routes
- `lib/db/src/schema` — PostgreSQL tables and Drizzle models
- `lib/api-spec/openapi.yaml` — source of truth for generated API validation and client hooks

## Architecture decisions

- User identity comes from a signed bearer token; every private data query is scoped to its user.
- Registration creates clearly labeled demo data for the new user so the dashboard is useful immediately.
- Gemini runs only in the API server and forecasts are persisted as non-guaranteed estimates.

## Product

Users can register, view and manage crop price history, filter by crop and market, chart prices, generate Gemini trend estimates, and review saved predictions.

## User preferences

Keep the MVP focused; avoid unrelated features and make sample data clearly distinct from live market data.

## Gotchas

- The backend uses `JWT_SECRET` when configured and otherwise uses Replit's `SESSION_SECRET`.
- After editing `lib/api-spec/openapi.yaml`, regenerate the client and schemas with the API spec codegen command.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
