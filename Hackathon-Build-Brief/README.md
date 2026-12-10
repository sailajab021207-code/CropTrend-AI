# CropTrend AI

CropTrend AI helps growers and small traders review historical crop prices, manage their own market records, and request cautious short-term price estimates.

## Features

- Account registration and login with bcrypt-hashed passwords and signed bearer tokens
- User-owned crop-price records with create, edit, delete, crop/market filters, and history charts
- Saved Gemini forecasts and a history of previous estimates
- Seeded demo data for Tomato, Rice, and Onion, clearly marked as sample data and not live government prices
- Responsive dashboard with loading, error, and empty states

## Stack and architecture

- React, Vite, Wouter, Tailwind CSS, Lucide, Recharts, TanStack Query
- Node.js, Express, Zod-generated API validation, PostgreSQL, Drizzle ORM
- Google Gemini via `@google/genai`, called only by the Express API
- `artifacts/croptrend-ai` is the web client; `artifacts/api-server` serves the REST API under `/api`; `lib/db` owns the schema and `lib/api-spec` is the API contract source

## Database schema

- `users`: name, normalized email, bcrypt password hash, created time
- `crop_prices`: owner, crop, market, location, price, unit, calendar date, demo flag, timestamps
- `predictions`: owner, crop, market, trend, confidence, estimated price, horizon, summary, factors, created time

Records and predictions are filtered by the authenticated user on the server. New accounts receive 30 labeled demo price records.

## Gemini forecast flow

The browser sends a crop and market to `POST /api/predictions`. The backend loads only that user's matching history, asks Gemini for structured JSON, validates the result, saves it to PostgreSQL, and returns it. Forecasts are estimates, not guaranteed future prices.

## Environment variables

- `DATABASE_URL`: Replit's built-in PostgreSQL URL (provided by Replit)
- `GEMINI_API_KEY`: Google Gemini API key, stored as a Replit Secret
- `JWT_SECRET`: optional signing secret; if unset, the backend uses Replit's `SESSION_SECRET`

Copy `.env.example` only for local setup; never commit real values. Do not expose any of these values in frontend code.

## Run locally in Replit

1. Install dependencies with `pnpm install`.
2. Push the development schema with `pnpm --filter @workspace/db run push`.
3. Start the `artifacts/api-server: API Server` and `artifacts/croptrend-ai: web` workflows.
4. Register an account to load the labeled demo data.

## Deployment

Publish from Replit after confirming `GEMINI_API_KEY` and either `SESSION_SECRET` or `JWT_SECRET` are available to the deployed API. Before routing users to the deployment, verify that its configured PostgreSQL database has the required schema. The development `push` command above does not migrate a separate production database.
