# Karaikudi — Tamil Heritage Photography

An immersive, first-person walk through a Chettinad mansion that doubles as a photography store.
Walk the Karaikudi street, enter the house, browse eight category rooms and the dining hall,
and buy prints, framed prints or digital downloads.

> **Status:** the frontend (`web/`) is complete. The API server (`server/`) is only partly built:
> config, auth, Supabase and Razorpay helpers exist, but the routes and webhooks don't yet.
> Until the API is running, the site loads the **sample catalogue** from `web/public/samples`.
> Every sample image is watermarked "SAMPLE". Checkout won't take a payment, because payments
> are only marked paid once the backend has verified them.

## Layout

| Path | What it holds |
|------|---------------|
| `web/` | React 19 + Vite + Three.js (R3F) frontend, Tailwind v4 |
| `shared/` | Types, categories and the pricing rules used by both sides |
| `server/` | Express API (in progress) |
| `supabase/migrations/` | Database schema, row-level security and storage buckets |

## Run locally

```bash
npm install
npm run dev --workspace web
```

To set environment variables, copy `web/.env.example` to `web/.env.local`.
Use the Supabase **anon** key only, never the service-role key.

## Build

```bash
npm run build --workspace web
```

`vercel.json` builds the `web` workspace and serves `web/dist` as a single-page app.
