# METRO BUILDER — Milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the smallest end-to-end vertical slice of METRO BUILDER — from an empty repo to: create Stations, create a Route with two Stations and one direction, position them on the schematic canvas, see the segment rendered. All CRUD flows through tRPC to MongoDB; write-verbs from non-localhost hosts are rejected.

**Architecture:** Next.js App Router with tRPC as the API layer, MongoDB as the datastore (Docker locally; Atlas connection reserved for deploy in a later milestone), React Flow for the schematic canvas. Domain types and pure functions live in `src/domain/`, tRPC procedures in `src/server/trpc/`, UI in `src/ui/` and `src/app/`. The `MONGODB_URI` env var is the only difference between local and deployed operation.

**Tech Stack:** Next.js 15, TypeScript 5, tRPC 11, MongoDB (via `mongodb` driver v6), React Flow 12, Tailwind CSS 4, Vitest 2, Zod 3, `@tanstack/react-query` v5, `superjson` 2, `mongodb-memory-server` 10 (for tests).

**Spec:** `plans/metro-builder-prd.md`

## Milestone 1 Scope

**In scope:**
- Project scaffold (Next.js, TS, Vitest, Tailwind)
- MongoDB connection + docker-compose for local dev
- tRPC server + client wiring
- Domain types for all entities (Station, Stop, Route, RouteDirection, Transfer, ScheduleWindow, DayType, PaymentType)
- Great-circle distance + auto-travel-time (pure)
- Stations CRUD (router + list panel + detail form)
- Routes CRUD (router + list panel + detail form)
- Route directions editor with auto-populated travel times, hand-editable
- Basic schematic canvas: render stations, select-and-click positioning, straight-line route rendering
- Route-builder mode (click stations in sequence)
- Localhost-only-write middleware

**Explicitly deferred to future milestones (each gets its own plan):**
- Schedule window editor UI (headway / explicit form)
- Timesheet computation + poster UI
- Transfers UI (backend types are defined; UI is not)
- Route bundling (parallel offset lines) — Milestone 1 draws straight overlapping lines
- Vercel + Atlas deployment setup
- Read-only visitor view refinements
- Calendar day-type exceptions

## Global Constraints

- **TypeScript strict mode.** `"strict": true` in `tsconfig.json`.
- **No drag interactions anywhere.** Positioning, sequencing, and edge-creation use select-then-click. No React Flow drag handlers, no drag-and-drop list reordering.
- **Schema in code.** Domain types live in TypeScript. No runtime schema editor, no config-file schema.
- **Two-level station model.** `Station` is the physical facility; `Stop` is a Route's presence at a Station. Never conflate the two.
- **Routes first-class; segments derived.** Rendered edges are computed from `RouteDirection.stops[]` consecutive pairs. No stored `Segment` entity.
- **ESM module system.** `"type": "module"` in `package.json`.
- **Package manager:** pnpm.
- **Every task ends with a commit** using conventional commit prefixes (`feat:`, `test:`, `chore:`, `fix:`, `docs:`).
- **Before each commit** run `pnpm typecheck && pnpm test --run` locally. If they fail, fix before committing (do not `--no-verify`).

## File Structure

```
package.json
tsconfig.json
next.config.ts
docker-compose.yml
.env.example
.env.local                                 (git-ignored)
.gitignore
vitest.config.ts
postcss.config.mjs

src/
  app/
    layout.tsx                             root layout with providers
    page.tsx                               main page: renders Layout
    globals.css                            tailwind entry
    api/
      trpc/
        [trpc]/
          route.ts                         Next.js route handler for tRPC
  middleware.ts                            localhost-only-write guard

  server/
    trpc/
      init.ts                              t, router, publicProcedure
      router.ts                            appRouter, combines routers
      routers/
        stations.ts                        Station CRUD procedures
        routes.ts                          Route CRUD procedures
    db/
      mongo.ts                             MongoClient singleton
      collections.ts                       typed collection accessors

  domain/
    types.ts                               all entity types + Zod schemas
    travel.ts                              Haversine + auto-travel-time
    ids.ts                                 id generation helpers

  ui/
    trpc.ts                                React tRPC client
    providers.tsx                          QueryClient + tRPC providers
    hooks/
      useSelection.ts                      selection context
      useRouteBuilder.ts                   route-builder mode state
    components/
      Layout.tsx                           three-panel grid shell
      ListPanel.tsx                        tab switcher: Stations / Routes
      StationList.tsx                      station list with select
      RouteList.tsx                        route list with select
      DetailPanel.tsx                      dispatches to correct form
      Canvas.tsx                           React Flow canvas
      RouteBuilderBanner.tsx               "Building: Line X" indicator
    forms/
      StationForm.tsx                      create/edit Station
      RouteForm.tsx                        create/edit Route (name/color/vehicleType/avgSpeedKmh)
      RouteDirectionsEditor.tsx            nested in RouteForm

tests/
  domain/
    travel.test.ts                         Haversine + auto-travel-time
  server/
    trpc/
      routers/
        stations.test.ts                   Station CRUD smoke test
        routes.test.ts                     Route CRUD smoke test
  middleware.test.ts                       localhost-only-write
```

---

## Task 1: Project scaffold — Next.js + TypeScript + Vitest + Tailwind

**Files:**
- Create: `package.json` (overwrite the currently untracked one)
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`

**Interfaces:**
- Consumes: nothing (this is the base task).
- Produces: `pnpm dev` starts Next.js at http://localhost:3000; `pnpm test` runs Vitest; `pnpm typecheck` runs `tsc --noEmit`; `pnpm build` produces a production build.

- [ ] **Step 1: Overwrite `package.json`**

The repo currently has an untracked `package.json`; replace it with:

```json
{
  "name": "metro-builder",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest",
    "typecheck": "tsc --noEmit"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:
```bash
pnpm add next@latest react@latest react-dom@latest
pnpm add -D typescript @types/react @types/react-dom @types/node vitest @vitest/ui tailwindcss @tailwindcss/postcss postcss
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Create `next.config.ts`**

```typescript
import type { NextConfig } from "next";
const config: NextConfig = {};
export default config;
```

- [ ] **Step 5: Create `postcss.config.mjs` and Tailwind entry**

`postcss.config.mjs`:
```javascript
export default {
  plugins: { "@tailwindcss/postcss": {} },
};
```

`src/app/globals.css`:
```css
@import "tailwindcss";
```

- [ ] **Step 6: Create `vitest.config.ts`**

```typescript
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    testTimeout: 30000,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
```

- [ ] **Step 7: Create `.gitignore`**

```
node_modules
.next
out
.env
.env.local
.env.*.local
coverage
.DS_Store
next-env.d.ts
```

- [ ] **Step 8: Create minimal app files**

`src/app/layout.tsx`:
```typescript
import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "METRO BUILDER" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

`src/app/page.tsx`:
```typescript
export default function Page() {
  return <main className="p-8">METRO BUILDER — scaffold up.</main>;
}
```

- [ ] **Step 9: Verify scaffold**

Run:
```bash
pnpm typecheck
pnpm build
pnpm test --run
```

Expected: typecheck passes with no errors, build succeeds, `test` prints "No test files found, exiting with code 0" (with a note; not an error).

- [ ] **Step 10: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts .gitignore src/app
git commit -m "chore: scaffold Next.js app with TS, Tailwind, Vitest"
```

---

## Task 2: MongoDB — docker-compose + connection singleton + typed collections

**Files:**
- Create: `docker-compose.yml`
- Create: `.env.example`
- Create: `.env.local`
- Create: `src/server/db/mongo.ts`
- Create: `src/server/db/collections.ts`

**Interfaces:**
- Consumes: nothing beyond Task 1.
- Produces:
  - `getMongoClient(): Promise<MongoClient>` — returns a lazily-connected shared client.
  - `getDb(): Promise<Db>` — returns the `metro_builder` database.
  - `stationsCollection(): Promise<Collection<StationDoc>>` — placeholder typed as `unknown` until Task 4 defines `StationDoc`; will be re-typed then.

- [ ] **Step 1: Add docker-compose.yml**

```yaml
services:
  mongo:
    image: mongo:7
    container_name: metro-builder-mongo
    ports:
      - "27017:27017"
    volumes:
      - metro_builder_mongo_data:/data/db
    restart: unless-stopped

volumes:
  metro_builder_mongo_data:
```

- [ ] **Step 2: Add env files**

`.env.example`:
```
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=metro_builder
```

`.env.local`:
```
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=metro_builder
```

- [ ] **Step 3: Install mongodb driver**

```bash
pnpm add mongodb
```

- [ ] **Step 4: Create the Mongo client singleton**

`src/server/db/mongo.ts`:
```typescript
import { MongoClient, type Db } from "mongodb";

let clientPromise: Promise<MongoClient> | undefined;

function makeClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  return new MongoClient(uri).connect();
}

export function getMongoClient(): Promise<MongoClient> {
  if (!clientPromise) clientPromise = makeClient();
  return clientPromise;
}

export async function getDb(): Promise<Db> {
  const dbName = process.env.MONGODB_DB;
  if (!dbName) throw new Error("MONGODB_DB is not set");
  const client = await getMongoClient();
  return client.db(dbName);
}

/** Test-only reset — do not call in application code. */
export function _resetMongoClientForTests(): void {
  clientPromise = undefined;
}
```

- [ ] **Step 5: Create typed collection accessors (placeholder document types)**

`src/server/db/collections.ts`:
```typescript
import type { Collection } from "mongodb";
import { getDb } from "./mongo";

// These document types are placeholders. Task 4 defines the real domain
// types; Task 6 replaces `unknown` with the domain document shapes.
export type StationDoc = unknown;
export type RouteDoc = unknown;
export type TransferDoc = unknown;

export async function stationsCollection(): Promise<Collection<StationDoc>> {
  const db = await getDb();
  return db.collection<StationDoc>("stations");
}

export async function routesCollection(): Promise<Collection<RouteDoc>> {
  const db = await getDb();
  return db.collection<RouteDoc>("routes");
}

export async function transfersCollection(): Promise<Collection<TransferDoc>> {
  const db = await getDb();
  return db.collection<TransferDoc>("transfers");
}
```

- [ ] **Step 6: Start Mongo and smoke-test the connection**

```bash
docker compose up -d
```

Then in a fresh terminal:
```bash
pnpm exec tsx -e "import('./src/server/db/mongo.ts').then(async m => { const c = await m.getMongoClient(); console.log('ok', (await c.db('admin').command({ping:1})).ok); await c.close(); })"
```

If `tsx` isn't installed: `pnpm add -D tsx` first. Expected output: `ok 1`.

- [ ] **Step 7: Add tsx as dev dep permanently (used by later tasks too)**

```bash
pnpm add -D tsx
```

- [ ] **Step 8: Verify typecheck**

```bash
pnpm typecheck
```

Expected: passes.

- [ ] **Step 9: Commit**

```bash
git add docker-compose.yml .env.example .gitignore src/server package.json pnpm-lock.yaml
git commit -m "chore: add MongoDB via docker-compose and typed collection accessors"
```

Note: `.env.local` is git-ignored and does not go in the commit. Verify with `git status`.

---

## Task 3: tRPC server + client + hello procedure

**Files:**
- Create: `src/server/trpc/init.ts`
- Create: `src/server/trpc/router.ts`
- Create: `src/app/api/trpc/[trpc]/route.ts`
- Create: `src/ui/trpc.ts`
- Create: `src/ui/providers.tsx`
- Modify: `src/app/layout.tsx` (wrap children in Providers)
- Modify: `src/app/page.tsx` (add a component that calls `trpc.hello.useQuery`)

**Interfaces:**
- Consumes: nothing beyond Tasks 1–2.
- Produces:
  - `t`, `router`, `publicProcedure` from `@/server/trpc/init` — building blocks for other routers.
  - `appRouter` from `@/server/trpc/router` and its exported `AppRouter` type.
  - `trpc` from `@/ui/trpc` — the React tRPC client. Later tasks call e.g. `trpc.stations.list.useQuery()`.
  - `Providers` component from `@/ui/providers` wrapping the app in `QueryClientProvider` and `trpc.Provider`.

- [ ] **Step 1: Install tRPC + friends**

```bash
pnpm add @trpc/server@next @trpc/client@next @trpc/react-query@next @tanstack/react-query zod superjson
```

- [ ] **Step 2: Create tRPC init module**

`src/server/trpc/init.ts`:
```typescript
import { initTRPC } from "@trpc/server";
import superjson from "superjson";

const t = initTRPC.create({ transformer: superjson });

export const router = t.router;
export const publicProcedure = t.procedure;
export const createCallerFactory = t.createCallerFactory;
```

- [ ] **Step 3: Create the app router with a hello procedure**

`src/server/trpc/router.ts`:
```typescript
import { z } from "zod";
import { router, publicProcedure } from "./init";

export const appRouter = router({
  hello: publicProcedure
    .input(z.object({ name: z.string() }).optional())
    .query(({ input }) => ({ message: `hello, ${input?.name ?? "world"}` })),
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 4: Create the Next.js route handler**

`src/app/api/trpc/[trpc]/route.ts`:
```typescript
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/trpc/router";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => ({}),
  });

export { handler as GET, handler as POST };
```

- [ ] **Step 5: Create the React tRPC client**

`src/ui/trpc.ts`:
```typescript
import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@/server/trpc/router";

export const trpc = createTRPCReact<AppRouter>();
```

- [ ] **Step 6: Create the Providers component**

`src/ui/providers.tsx`:
```typescript
"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import { trpc } from "./trpc";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc",
          transformer: superjson,
        }),
      ],
    }),
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
```

- [ ] **Step 7: Wrap the app in Providers**

Update `src/app/layout.tsx`:
```typescript
import "./globals.css";
import type { ReactNode } from "react";
import { Providers } from "@/ui/providers";

export const metadata = { title: "METRO BUILDER" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 8: Update the page to call `hello`**

Update `src/app/page.tsx`:
```typescript
"use client";
import { trpc } from "@/ui/trpc";

export default function Page() {
  const { data, isLoading } = trpc.hello.useQuery({ name: "metro" });
  return (
    <main className="p-8">
      {isLoading ? "..." : data?.message}
    </main>
  );
}
```

- [ ] **Step 9: Manually verify in the browser**

```bash
pnpm dev
```

Open http://localhost:3000. Expected: page displays `hello, metro`.

- [ ] **Step 10: Verify typecheck**

```bash
pnpm typecheck
```

Expected: passes.

- [ ] **Step 11: Commit**

```bash
git add src/server/trpc src/app src/ui package.json pnpm-lock.yaml
git commit -m "feat: wire tRPC with React Query and superjson"
```

---

## Task 4: Domain types + Zod schemas

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/ids.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (exported from `@/domain/types`):
  - Type aliases: `StationId`, `RouteId`, `StopId`, `TransferId` (all `string`).
  - Enums / literal unions: `DayType = 'weekday' | 'saturday' | 'sunday_holiday'`, `PaymentType = 'free' | 'paid'`.
  - Interfaces: `LatLon`, `Station`, `Stop`, `Route`, `RouteDirection`, `Transfer`, `ScheduleWindow`.
  - Zod schemas: `stationSchema`, `routeSchema`, `transferSchema`, `scheduleWindowSchema` (all `z.infer<...>` should equal the interface).
- Produces (exported from `@/domain/ids`):
  - `newId(): string` — 12-char base32 crockford-style id (or `nanoid` — see step 2).

- [ ] **Step 1: Install id/validator deps**

```bash
pnpm add nanoid
```
(Zod was installed in Task 3.)

- [ ] **Step 2: Create id helper**

`src/domain/ids.ts`:
```typescript
import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghjkmnpqrstvwxyz"; // no i/l/o/u
const nano = customAlphabet(alphabet, 12);

export function newId(): string {
  return nano();
}
```

- [ ] **Step 3: Create domain types with Zod schemas**

`src/domain/types.ts`:
```typescript
import { z } from "zod";

// --- id brands (as plain string aliases; brand via TS if you want later) ---
export type StationId = string;
export type RouteId = string;
export type StopId = string;
export type TransferId = string;

// --- enums ---
export const dayTypes = ["weekday", "saturday", "sunday_holiday"] as const;
export type DayType = (typeof dayTypes)[number];
export const dayTypeSchema = z.enum(dayTypes);

export const paymentTypes = ["free", "paid"] as const;
export type PaymentType = (typeof paymentTypes)[number];
export const paymentTypeSchema = z.enum(paymentTypes);

// --- primitives ---
export const latLonSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});
export type LatLon = z.infer<typeof latLonSchema>;

// --- Station ---
// Station.type is an open string in Milestone 1; will tighten to a union
// as the project accumulates values (per PRD extensibility guidance).
export const stationSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  neighborhood: z.string().default(""),
  address: z.string().default(""),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  type: z.string().default(""), // e.g. "metro_station", "bus_stop"
  schematicX: z.number().default(0),
  schematicY: z.number().default(0),
});
export type Station = z.infer<typeof stationSchema>;

// --- Stop (a route's presence at a station) ---
export const stopSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  platform: z.string().optional(),
});
export type Stop = z.infer<typeof stopSchema>;

// --- Schedule window (discriminated union) ---
export const headwayWindowSchema = z.object({
  kind: z.literal("headway"),
  dayType: dayTypeSchema,
  start: z.string().regex(/^\d{2}:\d{2}$/), // HH:MM
  end: z.string().regex(/^\d{2}:\d{2}$/),
  headwayMinutes: z.number().int().positive(),
  offsetMinutes: z.number().int().min(0).default(0),
});

export const explicitWindowSchema = z.object({
  kind: z.literal("explicit"),
  dayType: dayTypeSchema,
  times: z.array(z.string().regex(/^\d{2}:\d{2}$/)),
});

export const scheduleWindowSchema = z.discriminatedUnion("kind", [
  headwayWindowSchema,
  explicitWindowSchema,
]);
export type ScheduleWindow = z.infer<typeof scheduleWindowSchema>;

// --- RouteDirection ---
// Constraint: travelTimes.length === stops.length - 1 (checked in runtime code).
export const routeDirectionSchema = z.object({
  id: z.string(),
  name: z.string(), // "outbound", "inbound", or a user label
  stops: z.array(stopSchema),
  travelTimes: z.array(z.number().min(0)),
  schedule: z.array(scheduleWindowSchema).default([]),
});
export type RouteDirection = z.infer<typeof routeDirectionSchema>;

// --- Route ---
export const routeSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/), // hex color
  vehicleType: z.string().default(""), // e.g. "metro", "bus", "tram"
  avgSpeedKmh: z.number().positive().default(30),
  renderPriority: z.number().int().optional(),
  directions: z.array(routeDirectionSchema).min(1).max(2),
});
export type Route = z.infer<typeof routeSchema>;

// --- Transfer ---
export const transferSchema = z.object({
  id: z.string(),
  fromStopId: z.string(),
  toStopId: z.string(),
  walkTimeMinutes: z.number().min(0),
  payment: paymentTypeSchema,
});
export type Transfer = z.infer<typeof transferSchema>;
```

- [ ] **Step 4: Verify typecheck**

```bash
pnpm typecheck
```

Expected: passes.

- [ ] **Step 5: Commit**

```bash
git add src/domain package.json pnpm-lock.yaml
git commit -m "feat(domain): add core entity types and Zod schemas"
```

---

## Task 5: Great-circle distance + auto-travel-time (with tests)

**Files:**
- Create: `src/domain/travel.ts`
- Create: `tests/domain/travel.test.ts`

**Interfaces:**
- Consumes: `LatLon` from `@/domain/types`.
- Produces:
  - `haversineKm(a: LatLon, b: LatLon): number` — great-circle distance in kilometers.
  - `autoTravelTimeMinutes(a: LatLon, b: LatLon, avgSpeedKmh: number): number` — rounded to nearest 0.5 minute.

- [ ] **Step 1: Write the failing tests**

`tests/domain/travel.test.ts`:
```typescript
import { describe, it, expect } from "vitest";
import { haversineKm, autoTravelTimeMinutes } from "@/domain/travel";

describe("haversineKm", () => {
  it("returns 0 for identical points", () => {
    const p = { lat: -23.55, lon: -46.63 };
    expect(haversineKm(p, p)).toBe(0);
  });

  it("computes São Paulo Sé → Luz distance (~1.5 km)", () => {
    const se = { lat: -23.5505, lon: -46.6333 };
    const luz = { lat: -23.5343, lon: -46.6357 };
    const d = haversineKm(se, luz);
    expect(d).toBeGreaterThan(1.5);
    expect(d).toBeLessThan(2.0);
  });

  it("computes New York → Los Angeles (~3945 km)", () => {
    const nyc = { lat: 40.7128, lon: -74.006 };
    const la = { lat: 34.0522, lon: -118.2437 };
    const d = haversineKm(nyc, la);
    expect(d).toBeGreaterThan(3900);
    expect(d).toBeLessThan(4000);
  });

  it("is symmetric", () => {
    const a = { lat: 51.5, lon: -0.12 };
    const b = { lat: 48.85, lon: 2.35 };
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 6);
  });
});

describe("autoTravelTimeMinutes", () => {
  it("returns 0 minutes for identical points", () => {
    const p = { lat: -23.55, lon: -46.63 };
    expect(autoTravelTimeMinutes(p, p, 30)).toBe(0);
  });

  it("computes travel time given speed", () => {
    // 60 km at 60 km/h = 60 min
    const a = { lat: 0, lon: 0 };
    const b = { lat: 0, lon: 0.5393 }; // ~60 km east of null island
    const t = autoTravelTimeMinutes(a, b, 60);
    expect(t).toBeGreaterThan(58);
    expect(t).toBeLessThan(62);
  });

  it("throws on non-positive speed", () => {
    const p = { lat: 0, lon: 0 };
    expect(() => autoTravelTimeMinutes(p, p, 0)).toThrow();
    expect(() => autoTravelTimeMinutes(p, p, -10)).toThrow();
  });

  it("rounds to nearest 0.5 minute", () => {
    // Force a value that isn't a multiple of 0.5 without rounding.
    const a = { lat: 0, lon: 0 };
    const b = { lat: 0, lon: 0.01 }; // ~1.11 km at 60 km/h → 1.11 min → rounds to 1.0
    const t = autoTravelTimeMinutes(a, b, 60);
    expect(t * 2).toBe(Math.round(t * 2)); // t is a multiple of 0.5
  });
});
```

- [ ] **Step 2: Run the tests to confirm they fail**

```bash
pnpm test --run tests/domain/travel.test.ts
```

Expected: FAIL — module `@/domain/travel` cannot be resolved.

- [ ] **Step 3: Implement `travel.ts`**

`src/domain/travel.ts`:
```typescript
import type { LatLon } from "./types";

const EARTH_RADIUS_KM = 6371.0088;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function autoTravelTimeMinutes(
  a: LatLon,
  b: LatLon,
  avgSpeedKmh: number,
): number {
  if (avgSpeedKmh <= 0) {
    throw new Error("avgSpeedKmh must be positive");
  }
  const km = haversineKm(a, b);
  const minutes = (km / avgSpeedKmh) * 60;
  return Math.round(minutes * 2) / 2;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm test --run tests/domain/travel.test.ts
```

Expected: all pass.

- [ ] **Step 5: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 6: Commit**

```bash
git add src/domain/travel.ts tests/domain/travel.test.ts
git commit -m "feat(domain): add Haversine distance and auto-travel-time"
```

---

## Task 6: Re-type collections; Stations tRPC router + smoke test

**Files:**
- Modify: `src/server/db/collections.ts` (replace `unknown` doc types)
- Create: `src/server/trpc/routers/stations.ts`
- Modify: `src/server/trpc/router.ts` (register `stations` sub-router)
- Create: `tests/server/trpc/routers/stations.test.ts`

**Interfaces:**
- Consumes: `Station`, `stationSchema` from `@/domain/types`; `stationsCollection` from `@/server/db/collections`; `newId` from `@/domain/ids`; `router`, `publicProcedure`, `createCallerFactory` from `@/server/trpc/init`.
- Produces:
  - `stationsRouter` — attached to `appRouter` as `appRouter.stations` with these procedures:
    - `list: () => Station[]`
    - `byId: (input: { id: string }) => Station | null`
    - `create: (input: Omit<Station, "id">) => Station`
    - `update: (input: Station) => Station`
    - `delete: (input: { id: string }) => { deleted: number }`

- [ ] **Step 1: Install mongodb-memory-server for tests**

```bash
pnpm add -D mongodb-memory-server
```

- [ ] **Step 2: Tighten collection document type**

Update `src/server/db/collections.ts`:
```typescript
import type { Collection } from "mongodb";
import { getDb } from "./mongo";
import type { Station, Route, Transfer } from "@/domain/types";

export type StationDoc = Station;
export type RouteDoc = Route;
export type TransferDoc = Transfer;

export async function stationsCollection(): Promise<Collection<StationDoc>> {
  const db = await getDb();
  return db.collection<StationDoc>("stations");
}

export async function routesCollection(): Promise<Collection<RouteDoc>> {
  const db = await getDb();
  return db.collection<RouteDoc>("routes");
}

export async function transfersCollection(): Promise<Collection<TransferDoc>> {
  const db = await getDb();
  return db.collection<TransferDoc>("transfers");
}
```

- [ ] **Step 3: Write the failing smoke test**

`tests/server/trpc/routers/stations.test.ts`:
```typescript
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createCallerFactory } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";
import { _resetMongoClientForTests, getDb } from "@/server/db/mongo";

let mongod: MongoMemoryServer;
const createCaller = createCallerFactory(appRouter);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_DB = "metro_builder_test";
});

afterAll(async () => {
  _resetMongoClientForTests();
  await mongod.stop();
});

beforeEach(async () => {
  const db = await getDb();
  await db.collection("stations").deleteMany({});
});

describe("stations router", () => {
  it("list returns empty array initially", async () => {
    const caller = createCaller({});
    const result = await caller.stations.list();
    expect(result).toEqual([]);
  });

  it("creates a station and returns it in list", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create({
      name: "Paulista",
      neighborhood: "Bela Vista",
      address: "Av. Paulista",
      lat: -23.5613,
      lon: -46.6553,
      type: "metro_station",
      schematicX: 0,
      schematicY: 0,
    });
    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Paulista");

    const list = await caller.stations.list();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(created.id);
  });

  it("byId returns the created station", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create({
      name: "Luz",
      neighborhood: "",
      address: "",
      lat: -23.5343,
      lon: -46.6357,
      type: "",
      schematicX: 0,
      schematicY: 0,
    });
    const found = await caller.stations.byId({ id: created.id });
    expect(found?.name).toBe("Luz");
  });

  it("update modifies fields and preserves id", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create({
      name: "Sé",
      neighborhood: "",
      address: "",
      lat: -23.5505,
      lon: -46.6333,
      type: "",
      schematicX: 0,
      schematicY: 0,
    });
    const updated = await caller.stations.update({
      ...created,
      name: "Sé Renamed",
    });
    expect(updated.id).toBe(created.id);
    expect(updated.name).toBe("Sé Renamed");
  });

  it("delete removes the station", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create({
      name: "Temp",
      neighborhood: "",
      address: "",
      lat: 0,
      lon: 0,
      type: "",
      schematicX: 0,
      schematicY: 0,
    });
    const del = await caller.stations.delete({ id: created.id });
    expect(del.deleted).toBe(1);
    const list = await caller.stations.list();
    expect(list).toHaveLength(0);
  });
});
```

- [ ] **Step 4: Run the failing test**

```bash
pnpm test --run tests/server/trpc/routers/stations.test.ts
```

Expected: FAIL — `appRouter.stations` does not exist.

- [ ] **Step 5: Implement the stations router**

`src/server/trpc/routers/stations.ts`:
```typescript
import { z } from "zod";
import { router, publicProcedure } from "@/server/trpc/init";
import { stationsCollection } from "@/server/db/collections";
import { stationSchema, type Station } from "@/domain/types";
import { newId } from "@/domain/ids";

const createInput = stationSchema.omit({ id: true });

export const stationsRouter = router({
  list: publicProcedure.query(async () => {
    const col = await stationsCollection();
    const docs = await col.find({}, { projection: { _id: 0 } }).toArray();
    return docs as Station[];
  }),

  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const col = await stationsCollection();
      const doc = await col.findOne(
        { id: input.id },
        { projection: { _id: 0 } },
      );
      return (doc as Station | null) ?? null;
    }),

  create: publicProcedure.input(createInput).mutation(async ({ input }) => {
    const col = await stationsCollection();
    const station: Station = { ...input, id: newId() };
    await col.insertOne(station);
    return station;
  }),

  update: publicProcedure.input(stationSchema).mutation(async ({ input }) => {
    const col = await stationsCollection();
    await col.replaceOne({ id: input.id }, input, { upsert: false });
    return input;
  }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const col = await stationsCollection();
      const res = await col.deleteOne({ id: input.id });
      return { deleted: res.deletedCount };
    }),
});
```

- [ ] **Step 6: Register the sub-router**

Update `src/server/trpc/router.ts`:
```typescript
import { z } from "zod";
import { router, publicProcedure } from "./init";
import { stationsRouter } from "./routers/stations";

export const appRouter = router({
  hello: publicProcedure
    .input(z.object({ name: z.string() }).optional())
    .query(({ input }) => ({ message: `hello, ${input?.name ?? "world"}` })),
  stations: stationsRouter,
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 7: Run tests to verify they pass**

```bash
pnpm test --run tests/server/trpc/routers/stations.test.ts
```

Expected: all 5 tests pass.

- [ ] **Step 8: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 9: Commit**

```bash
git add src/server src/domain tests/server package.json pnpm-lock.yaml
git commit -m "feat(api): add stations tRPC router with in-memory mongo tests"
```

---

## Task 7: Routes tRPC router + smoke test

**Files:**
- Create: `src/server/trpc/routers/routes.ts`
- Modify: `src/server/trpc/router.ts`
- Create: `tests/server/trpc/routers/routes.test.ts`

**Interfaces:**
- Consumes: `Route`, `routeSchema` from `@/domain/types`; `routesCollection`; `newId`.
- Produces:
  - `routesRouter` — attached to `appRouter.routes`:
    - `list: () => Route[]`
    - `byId: (input: { id: string }) => Route | null`
    - `create: (input: Omit<Route, "id">) => Route`
    - `update: (input: Route) => Route`
    - `delete: (input: { id: string }) => { deleted: number }`

- [ ] **Step 1: Write the failing test**

`tests/server/trpc/routers/routes.test.ts`:
```typescript
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createCallerFactory } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";
import { _resetMongoClientForTests, getDb } from "@/server/db/mongo";
import { newId } from "@/domain/ids";

let mongod: MongoMemoryServer;
const createCaller = createCallerFactory(appRouter);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_DB = "metro_builder_test";
});

afterAll(async () => {
  _resetMongoClientForTests();
  await mongod.stop();
});

beforeEach(async () => {
  const db = await getDb();
  await db.collection("routes").deleteMany({});
});

describe("routes router", () => {
  it("list returns empty array initially", async () => {
    const caller = createCaller({});
    expect(await caller.routes.list()).toEqual([]);
  });

  it("creates a route with one direction", async () => {
    const caller = createCaller({});
    const created = await caller.routes.create({
      name: "Line 4 - Yellow",
      color: "#ffcc00",
      vehicleType: "metro",
      avgSpeedKmh: 40,
      directions: [
        {
          id: newId(),
          name: "outbound",
          stops: [],
          travelTimes: [],
          schedule: [],
        },
      ],
    });
    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Line 4 - Yellow");
    expect(created.directions).toHaveLength(1);

    const list = await caller.routes.list();
    expect(list).toHaveLength(1);
  });

  it("update modifies and preserves id", async () => {
    const caller = createCaller({});
    const r = await caller.routes.create({
      name: "R1",
      color: "#000000",
      vehicleType: "bus",
      avgSpeedKmh: 25,
      directions: [
        { id: newId(), name: "outbound", stops: [], travelTimes: [], schedule: [] },
      ],
    });
    const updated = await caller.routes.update({ ...r, name: "R1-renamed" });
    expect(updated.id).toBe(r.id);
    expect(updated.name).toBe("R1-renamed");
  });

  it("delete removes the route", async () => {
    const caller = createCaller({});
    const r = await caller.routes.create({
      name: "R2",
      color: "#111111",
      vehicleType: "bus",
      avgSpeedKmh: 25,
      directions: [
        { id: newId(), name: "outbound", stops: [], travelTimes: [], schedule: [] },
      ],
    });
    expect((await caller.routes.delete({ id: r.id })).deleted).toBe(1);
    expect(await caller.routes.list()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the failing test**

```bash
pnpm test --run tests/server/trpc/routers/routes.test.ts
```

Expected: FAIL — `appRouter.routes` does not exist.

- [ ] **Step 3: Implement the routes router**

`src/server/trpc/routers/routes.ts`:
```typescript
import { z } from "zod";
import { router, publicProcedure } from "@/server/trpc/init";
import { routesCollection } from "@/server/db/collections";
import { routeSchema, type Route } from "@/domain/types";
import { newId } from "@/domain/ids";

const createInput = routeSchema.omit({ id: true });

export const routesRouter = router({
  list: publicProcedure.query(async () => {
    const col = await routesCollection();
    return (await col.find({}, { projection: { _id: 0 } }).toArray()) as Route[];
  }),

  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const col = await routesCollection();
      const doc = await col.findOne(
        { id: input.id },
        { projection: { _id: 0 } },
      );
      return (doc as Route | null) ?? null;
    }),

  create: publicProcedure.input(createInput).mutation(async ({ input }) => {
    const col = await routesCollection();
    const route: Route = { ...input, id: newId() };
    await col.insertOne(route);
    return route;
  }),

  update: publicProcedure.input(routeSchema).mutation(async ({ input }) => {
    const col = await routesCollection();
    await col.replaceOne({ id: input.id }, input, { upsert: false });
    return input;
  }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const col = await routesCollection();
      const res = await col.deleteOne({ id: input.id });
      return { deleted: res.deletedCount };
    }),
});
```

- [ ] **Step 4: Register the sub-router**

Update `src/server/trpc/router.ts`:
```typescript
import { z } from "zod";
import { router, publicProcedure } from "./init";
import { stationsRouter } from "./routers/stations";
import { routesRouter } from "./routers/routes";

export const appRouter = router({
  hello: publicProcedure
    .input(z.object({ name: z.string() }).optional())
    .query(({ input }) => ({ message: `hello, ${input?.name ?? "world"}` })),
  stations: stationsRouter,
  routes: routesRouter,
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 5: Run tests**

```bash
pnpm test --run tests/server/trpc/routers/routes.test.ts
```

Expected: all pass.

- [ ] **Step 6: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/server tests/server
git commit -m "feat(api): add routes tRPC router"
```

---

## Task 8: UI shell — three-panel layout + selection context

**Files:**
- Create: `src/ui/hooks/useSelection.ts`
- Create: `src/ui/components/Layout.tsx`
- Create: `src/ui/components/ListPanel.tsx` (empty tabs shell)
- Create: `src/ui/components/DetailPanel.tsx` (empty shell)
- Create: `src/ui/components/Canvas.tsx` (placeholder text)
- Modify: `src/app/page.tsx` (render Layout instead of hello demo)

**Interfaces:**
- Consumes: nothing new.
- Produces:
  - `SelectionProvider`, `useSelection`, `Selection` from `@/ui/hooks/useSelection`. `Selection` shape: `{ kind: 'station' | 'route', id: string } | null`.
  - `Layout` — a client component rendering three columns: list (left, 320px), canvas (center, flex-1), detail (right, 400px).

- [ ] **Step 1: Create the selection hook + context**

`src/ui/hooks/useSelection.ts`:
```typescript
"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

export type Selection =
  | { kind: "station"; id: string }
  | { kind: "route"; id: string }
  | null;

type Ctx = {
  selection: Selection;
  select: (s: Selection) => void;
};

const SelectionContext = createContext<Ctx | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(null);
  return (
    <SelectionContext.Provider value={{ selection, select: setSelection }}>
      {children}
    </SelectionContext.Provider>
  );
}

export function useSelection(): Ctx {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection outside SelectionProvider");
  return ctx;
}
```

- [ ] **Step 2: Create the placeholder panels**

`src/ui/components/ListPanel.tsx`:
```typescript
"use client";
export function ListPanel() {
  return (
    <aside className="w-80 border-r border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">
        Lists
      </div>
      <div className="text-neutral-400">list panel placeholder</div>
    </aside>
  );
}
```

`src/ui/components/DetailPanel.tsx`:
```typescript
"use client";
import { useSelection } from "@/ui/hooks/useSelection";

export function DetailPanel() {
  const { selection } = useSelection();
  return (
    <aside className="w-[400px] border-l border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <div className="text-xs uppercase tracking-wide text-neutral-500 mb-2">
        Details
      </div>
      {!selection ? (
        <div className="text-neutral-400">nothing selected</div>
      ) : (
        <div className="text-neutral-400">
          {selection.kind} {selection.id}
        </div>
      )}
    </aside>
  );
}
```

`src/ui/components/Canvas.tsx`:
```typescript
"use client";
export function Canvas() {
  return (
    <div className="flex-1 bg-neutral-900 text-neutral-100 flex items-center justify-center">
      <span className="text-neutral-500">canvas placeholder</span>
    </div>
  );
}
```

- [ ] **Step 3: Create the Layout component**

`src/ui/components/Layout.tsx`:
```typescript
"use client";
import { SelectionProvider } from "@/ui/hooks/useSelection";
import { ListPanel } from "./ListPanel";
import { DetailPanel } from "./DetailPanel";
import { Canvas } from "./Canvas";

export function Layout() {
  return (
    <SelectionProvider>
      <div className="flex h-screen w-screen overflow-hidden">
        <ListPanel />
        <Canvas />
        <DetailPanel />
      </div>
    </SelectionProvider>
  );
}
```

- [ ] **Step 4: Point the page at Layout**

Update `src/app/page.tsx`:
```typescript
import { Layout } from "@/ui/components/Layout";

export default function Page() {
  return <Layout />;
}
```

- [ ] **Step 5: Manually verify**

```bash
pnpm dev
```

Expected: three-column layout, dark background, placeholder text in each panel.

- [ ] **Step 6: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/ui src/app/page.tsx
git commit -m "feat(ui): three-panel shell with selection context"
```

---

## Task 9: Stations UI — list + form + create/edit/delete

**Files:**
- Create: `src/ui/components/StationList.tsx`
- Create: `src/ui/forms/StationForm.tsx`
- Modify: `src/ui/components/ListPanel.tsx`
- Modify: `src/ui/components/DetailPanel.tsx`

**Interfaces:**
- Consumes: `trpc.stations.list/byId/create/update/delete`; `useSelection`.
- Produces: end-to-end Station CRUD via the UI. Selecting a station in the list sets `selection = { kind: 'station', id }`; DetailPanel then renders `StationForm` prefilled with that station.

- [ ] **Step 1: Create the StationList component**

`src/ui/components/StationList.tsx`:
```typescript
"use client";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";

export function StationList() {
  const { selection, select } = useSelection();
  const stations = trpc.stations.list.useQuery();

  const utils = trpc.useUtils();
  const create = trpc.stations.create.useMutation({
    onSuccess: (created) => {
      utils.stations.list.invalidate();
      select({ kind: "station", id: created.id });
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wide text-neutral-500">
          Stations
        </div>
        <button
          type="button"
          className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800"
          onClick={() =>
            create.mutate({
              name: "New station",
              neighborhood: "",
              address: "",
              lat: 0,
              lon: 0,
              type: "",
              schematicX: 0,
              schematicY: 0,
            })
          }
          disabled={create.isPending}
        >
          + New
        </button>
      </div>
      <ul className="space-y-1">
        {stations.data?.map((s) => {
          const isSelected =
            selection?.kind === "station" && selection.id === s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                className={`w-full text-left px-2 py-1 rounded text-sm ${
                  isSelected
                    ? "bg-neutral-800 text-white"
                    : "text-neutral-300 hover:bg-neutral-900"
                }`}
                onClick={() => select({ kind: "station", id: s.id })}
              >
                {s.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Create the StationForm component**

`src/ui/forms/StationForm.tsx`:
```typescript
"use client";
import { useEffect, useState } from "react";
import { trpc } from "@/ui/trpc";
import type { Station } from "@/domain/types";
import { useSelection } from "@/ui/hooks/useSelection";

export function StationForm({ stationId }: { stationId: string }) {
  const utils = trpc.useUtils();
  const { select } = useSelection();
  const query = trpc.stations.byId.useQuery({ id: stationId });
  const update = trpc.stations.update.useMutation({
    onSuccess: () => {
      utils.stations.list.invalidate();
      utils.stations.byId.invalidate({ id: stationId });
    },
  });
  const del = trpc.stations.delete.useMutation({
    onSuccess: () => {
      utils.stations.list.invalidate();
      select(null);
    },
  });

  const [draft, setDraft] = useState<Station | null>(null);
  useEffect(() => {
    if (query.data) setDraft(query.data);
  }, [query.data]);

  if (query.isLoading || !draft) return <div>Loading…</div>;

  const set = <K extends keyof Station>(k: K, v: Station[K]) =>
    setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft) update.mutate(draft);
      }}
    >
      <Field label="Name">
        <input
          className="input"
          value={draft.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>
      <Field label="Type">
        <input
          className="input"
          value={draft.type}
          onChange={(e) => set("type", e.target.value)}
        />
      </Field>
      <Field label="Neighborhood">
        <input
          className="input"
          value={draft.neighborhood}
          onChange={(e) => set("neighborhood", e.target.value)}
        />
      </Field>
      <Field label="Address">
        <input
          className="input"
          value={draft.address}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Lat">
          <input
            className="input"
            type="number"
            step="0.0001"
            value={draft.lat}
            onChange={(e) => set("lat", Number(e.target.value))}
          />
        </Field>
        <Field label="Lon">
          <input
            className="input"
            type="number"
            step="0.0001"
            value={draft.lon}
            onChange={(e) => set("lon", Number(e.target.value))}
          />
        </Field>
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          className="btn-primary"
          disabled={update.isPending}
        >
          Save
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => del.mutate({ id: draft.id })}
        >
          Delete
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      {children}
    </label>
  );
}
```

Add utility classes to `src/app/globals.css`:
```css
@import "tailwindcss";

@layer components {
  .input {
    @apply w-full bg-neutral-900 border border-neutral-800 rounded px-2 py-1 text-sm text-neutral-100 focus:outline-none focus:ring-1 focus:ring-blue-500;
  }
  .btn-primary {
    @apply bg-blue-600 hover:bg-blue-500 text-white text-sm px-3 py-1.5 rounded disabled:opacity-50;
  }
  .btn-danger {
    @apply bg-red-700 hover:bg-red-600 text-white text-sm px-3 py-1.5 rounded;
  }
}
```

- [ ] **Step 3: Wire ListPanel to render StationList**

Update `src/ui/components/ListPanel.tsx`:
```typescript
"use client";
import { StationList } from "./StationList";

export function ListPanel() {
  return (
    <aside className="w-80 border-r border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <StationList />
    </aside>
  );
}
```

- [ ] **Step 4: Wire DetailPanel to render StationForm**

Update `src/ui/components/DetailPanel.tsx`:
```typescript
"use client";
import { useSelection } from "@/ui/hooks/useSelection";
import { StationForm } from "@/ui/forms/StationForm";

export function DetailPanel() {
  const { selection } = useSelection();
  return (
    <aside className="w-[400px] border-l border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <div className="text-xs uppercase tracking-wide text-neutral-500 mb-3">
        Details
      </div>
      {!selection && <div className="text-neutral-400">nothing selected</div>}
      {selection?.kind === "station" && (
        <StationForm stationId={selection.id} />
      )}
    </aside>
  );
}
```

- [ ] **Step 5: Manually verify end-to-end**

```bash
pnpm dev
```

- Click "+ New" — a "New station" appears in the list and becomes selected.
- Edit name to "Paulista", set lat `-23.5613`, lon `-46.6553`, type `metro_station`, click Save.
- Refresh the page. The station persists.
- Click Delete. It disappears from the list.

- [ ] **Step 6: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/ui src/app/globals.css
git commit -m "feat(ui): stations list, detail form, and CRUD wiring"
```

---

## Task 10: Routes UI — list + form (without directions editor)

**Files:**
- Create: `src/ui/components/RouteList.tsx`
- Create: `src/ui/forms/RouteForm.tsx`
- Modify: `src/ui/components/ListPanel.tsx` (add Routes section)
- Modify: `src/ui/components/DetailPanel.tsx` (dispatch on selection.kind === 'route')

**Interfaces:**
- Consumes: `trpc.routes.*`.
- Produces: create/edit/delete Routes with `name`, `color`, `vehicleType`, `avgSpeedKmh`. Directions are created with a single empty outbound direction by default; the directions editor comes in Task 11.

- [ ] **Step 1: Create the RouteList component**

`src/ui/components/RouteList.tsx`:
```typescript
"use client";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";
import { newId } from "@/domain/ids";

export function RouteList() {
  const { selection, select } = useSelection();
  const routes = trpc.routes.list.useQuery();
  const utils = trpc.useUtils();

  const create = trpc.routes.create.useMutation({
    onSuccess: (created) => {
      utils.routes.list.invalidate();
      select({ kind: "route", id: created.id });
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wide text-neutral-500">
          Routes
        </div>
        <button
          type="button"
          className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800"
          disabled={create.isPending}
          onClick={() =>
            create.mutate({
              name: "New route",
              color: "#3b82f6",
              vehicleType: "",
              avgSpeedKmh: 30,
              directions: [
                {
                  id: newId(),
                  name: "outbound",
                  stops: [],
                  travelTimes: [],
                  schedule: [],
                },
              ],
            })
          }
        >
          + New
        </button>
      </div>
      <ul className="space-y-1">
        {routes.data?.map((r) => {
          const isSelected =
            selection?.kind === "route" && selection.id === r.id;
          return (
            <li key={r.id}>
              <button
                type="button"
                className={`w-full flex items-center gap-2 text-left px-2 py-1 rounded text-sm ${
                  isSelected
                    ? "bg-neutral-800 text-white"
                    : "text-neutral-300 hover:bg-neutral-900"
                }`}
                onClick={() => select({ kind: "route", id: r.id })}
              >
                <span
                  className="inline-block w-3 h-3 rounded"
                  style={{ backgroundColor: r.color }}
                />
                {r.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Create the RouteForm component (without directions editor)**

`src/ui/forms/RouteForm.tsx`:
```typescript
"use client";
import { useEffect, useState } from "react";
import { trpc } from "@/ui/trpc";
import type { Route } from "@/domain/types";
import { useSelection } from "@/ui/hooks/useSelection";

export function RouteForm({ routeId }: { routeId: string }) {
  const utils = trpc.useUtils();
  const { select } = useSelection();
  const query = trpc.routes.byId.useQuery({ id: routeId });
  const update = trpc.routes.update.useMutation({
    onSuccess: () => {
      utils.routes.list.invalidate();
      utils.routes.byId.invalidate({ id: routeId });
    },
  });
  const del = trpc.routes.delete.useMutation({
    onSuccess: () => {
      utils.routes.list.invalidate();
      select(null);
    },
  });

  const [draft, setDraft] = useState<Route | null>(null);
  useEffect(() => {
    if (query.data) setDraft(query.data);
  }, [query.data]);

  if (query.isLoading || !draft) return <div>Loading…</div>;

  const set = <K extends keyof Route>(k: K, v: Route[K]) =>
    setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft) update.mutate(draft);
      }}
    >
      <label className="block">
        <div className="text-xs text-neutral-400 mb-1">Name</div>
        <input
          className="input"
          value={draft.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </label>
      <label className="block">
        <div className="text-xs text-neutral-400 mb-1">Color</div>
        <input
          className="input"
          type="color"
          value={draft.color}
          onChange={(e) => set("color", e.target.value)}
        />
      </label>
      <label className="block">
        <div className="text-xs text-neutral-400 mb-1">Vehicle type</div>
        <input
          className="input"
          placeholder="metro / bus / tram"
          value={draft.vehicleType}
          onChange={(e) => set("vehicleType", e.target.value)}
        />
      </label>
      <label className="block">
        <div className="text-xs text-neutral-400 mb-1">Avg speed (km/h)</div>
        <input
          className="input"
          type="number"
          value={draft.avgSpeedKmh}
          onChange={(e) => set("avgSpeedKmh", Number(e.target.value))}
        />
      </label>

      <div className="pt-2 text-xs text-neutral-500">
        Directions editor comes in the next task.
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          className="btn-primary"
          disabled={update.isPending}
        >
          Save
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => del.mutate({ id: draft.id })}
        >
          Delete
        </button>
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Add Routes section to ListPanel**

Update `src/ui/components/ListPanel.tsx`:
```typescript
"use client";
import { StationList } from "./StationList";
import { RouteList } from "./RouteList";

export function ListPanel() {
  return (
    <aside className="w-80 border-r border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto space-y-6">
      <StationList />
      <RouteList />
    </aside>
  );
}
```

- [ ] **Step 4: Dispatch RouteForm in DetailPanel**

Update `src/ui/components/DetailPanel.tsx`:
```typescript
"use client";
import { useSelection } from "@/ui/hooks/useSelection";
import { StationForm } from "@/ui/forms/StationForm";
import { RouteForm } from "@/ui/forms/RouteForm";

export function DetailPanel() {
  const { selection } = useSelection();
  return (
    <aside className="w-[400px] border-l border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <div className="text-xs uppercase tracking-wide text-neutral-500 mb-3">
        Details
      </div>
      {!selection && <div className="text-neutral-400">nothing selected</div>}
      {selection?.kind === "station" && <StationForm stationId={selection.id} />}
      {selection?.kind === "route" && <RouteForm routeId={selection.id} />}
    </aside>
  );
}
```

- [ ] **Step 5: Manually verify**

```bash
pnpm dev
```

- Click "+ New" under Routes. A "New route" appears with a color chip.
- Edit its name to "Line 4 - Yellow", set color to `#ffcc00`, vehicleType `metro`, avgSpeed `40`. Save.
- Reload — the route persists.
- Delete it — it disappears.

- [ ] **Step 6: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/ui
git commit -m "feat(ui): routes list and basic detail form"
```

---

## Task 11: Route directions editor with auto-populated travel times

**Files:**
- Create: `src/ui/forms/RouteDirectionsEditor.tsx`
- Modify: `src/ui/forms/RouteForm.tsx` (embed the directions editor)

**Interfaces:**
- Consumes: `trpc.stations.list` (for the "add stop" picker); `autoTravelTimeMinutes` from `@/domain/travel`; `newId`.
- Produces: an editor that, given a `Route`, lets the user:
  - Add a stop to a direction's `stops[]` by picking a Station from a select list.
  - Remove a stop from the sequence.
  - Reorder stops via up/down buttons (no drag).
  - See auto-populated `travelTimes[]` computed from adjacent stops' lat/lon and `route.avgSpeedKmh`.
  - Hand-edit any travel time via an input; the override is preserved through subsequent auto-recomputes for other segments.

**Design note:** to support "hand-edit persists," we track a `Set<number>` of segment indices the user has manually touched. Auto-recompute only fills untouched slots. When a stop is inserted/removed/reordered, the touched set is remapped by index. This complexity is contained inside this editor component.

- [ ] **Step 1: Create the editor**

`src/ui/forms/RouteDirectionsEditor.tsx`:
```typescript
"use client";
import { useMemo, useState } from "react";
import { trpc } from "@/ui/trpc";
import type { Route, RouteDirection, Stop } from "@/domain/types";
import { autoTravelTimeMinutes } from "@/domain/travel";
import { newId } from "@/domain/ids";

type Props = {
  route: Route;
  onChange: (route: Route) => void;
};

export function RouteDirectionsEditor({ route, onChange }: Props) {
  const stationsQuery = trpc.stations.list.useQuery();
  const stations = stationsQuery.data ?? [];
  const stationById = useMemo(
    () => new Map(stations.map((s) => [s.id, s])),
    [stations],
  );

  function updateDirection(idx: number, next: RouteDirection) {
    const directions = [...route.directions];
    directions[idx] = next;
    onChange({ ...route, directions });
  }

  return (
    <div className="space-y-4">
      {route.directions.map((d, i) => (
        <DirectionBlock
          key={d.id}
          direction={d}
          avgSpeedKmh={route.avgSpeedKmh}
          stationById={stationById}
          allStations={stations}
          onChange={(next) => updateDirection(i, next)}
        />
      ))}
    </div>
  );
}

type BlockProps = {
  direction: RouteDirection;
  avgSpeedKmh: number;
  stationById: Map<string, { lat: number; lon: number; name: string }>;
  allStations: { id: string; name: string; lat: number; lon: number }[];
  onChange: (d: RouteDirection) => void;
};

function DirectionBlock({
  direction,
  avgSpeedKmh,
  stationById,
  allStations,
  onChange,
}: BlockProps) {
  const [pickerValue, setPickerValue] = useState("");
  // Track which segment travel-times have been manually overridden.
  // Stored as an array parallel to travelTimes for JSON serializability.
  const [touched, setTouched] = useState<boolean[]>(
    () => direction.travelTimes.map(() => false),
  );

  function recomputeUntouched(stops: Stop[], oldTimes: number[], oldTouched: boolean[]): {
    times: number[];
    touched: boolean[];
  } {
    const times: number[] = [];
    const nextTouched: boolean[] = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stationById.get(stops[i].stationId);
      const b = stationById.get(stops[i + 1].stationId);
      const wasTouched = oldTouched[i] ?? false;
      if (wasTouched && oldTimes[i] !== undefined) {
        times.push(oldTimes[i]);
        nextTouched.push(true);
      } else if (a && b) {
        times.push(autoTravelTimeMinutes(a, b, avgSpeedKmh));
        nextTouched.push(false);
      } else {
        times.push(0);
        nextTouched.push(false);
      }
    }
    return { times, touched: nextTouched };
  }

  function addStop(stationId: string) {
    if (!stationId) return;
    const stops = [...direction.stops, { id: newId(), stationId }];
    const { times, touched: newTouched } = recomputeUntouched(
      stops,
      direction.travelTimes,
      touched,
    );
    setTouched(newTouched);
    onChange({ ...direction, stops, travelTimes: times });
    setPickerValue("");
  }

  function removeAt(idx: number) {
    const stops = direction.stops.filter((_, i) => i !== idx);
    // Remap touched: the segment at idx-1 (if any) may be joined; drop touched[idx-1] and touched[idx]
    // then splice a fresh (not touched) marker where the join would be.
    const oldTimes = direction.travelTimes;
    const nextOldTimes = [...oldTimes];
    const nextOldTouched = [...touched];
    if (idx > 0 && idx < oldTimes.length) {
      nextOldTimes.splice(idx - 1, 2, 0);
      nextOldTouched.splice(idx - 1, 2, false);
    } else if (idx === 0 && oldTimes.length > 0) {
      nextOldTimes.splice(0, 1);
      nextOldTouched.splice(0, 1);
    } else if (idx === oldTimes.length) {
      nextOldTimes.splice(idx - 1, 1);
      nextOldTouched.splice(idx - 1, 1);
    }
    const { times, touched: t2 } = recomputeUntouched(
      stops,
      nextOldTimes,
      nextOldTouched,
    );
    setTouched(t2);
    onChange({ ...direction, stops, travelTimes: times });
  }

  function move(idx: number, delta: -1 | 1) {
    const j = idx + delta;
    if (j < 0 || j >= direction.stops.length) return;
    const stops = [...direction.stops];
    [stops[idx], stops[j]] = [stops[j], stops[idx]];
    // Any move invalidates adjacent segment overrides — simplest correct
    // behavior is to reset touched entirely.
    const { times, touched: t2 } = recomputeUntouched(stops, [], []);
    setTouched(t2);
    onChange({ ...direction, stops, travelTimes: times });
  }

  function setTravelTime(idx: number, value: number) {
    const travelTimes = [...direction.travelTimes];
    travelTimes[idx] = value;
    const nextTouched = [...touched];
    nextTouched[idx] = true;
    setTouched(nextTouched);
    onChange({ ...direction, travelTimes });
  }

  return (
    <div className="border border-neutral-800 rounded p-3">
      <div className="flex items-center justify-between mb-2">
        <input
          className="input w-40"
          value={direction.name}
          onChange={(e) => onChange({ ...direction, name: e.target.value })}
        />
        <span className="text-xs text-neutral-500">
          {direction.stops.length} stops
        </span>
      </div>

      <ol className="space-y-1 text-sm">
        {direction.stops.map((s, i) => (
          <li key={s.id}>
            <div className="flex items-center gap-2">
              <span className="w-6 text-right text-neutral-500">{i + 1}</span>
              <span className="flex-1 text-neutral-100">
                {stationById.get(s.stationId)?.name ?? "(unknown)"}
              </span>
              <button
                type="button"
                className="text-xs px-1 text-neutral-400 hover:text-white"
                onClick={() => move(i, -1)}
                aria-label="Move up"
              >
                ↑
              </button>
              <button
                type="button"
                className="text-xs px-1 text-neutral-400 hover:text-white"
                onClick={() => move(i, 1)}
                aria-label="Move down"
              >
                ↓
              </button>
              <button
                type="button"
                className="text-xs px-1 text-red-400 hover:text-red-200"
                onClick={() => removeAt(i)}
                aria-label="Remove"
              >
                ×
              </button>
            </div>
            {i < direction.stops.length - 1 && (
              <div className="ml-8 flex items-center gap-2 text-xs text-neutral-500">
                <span>→</span>
                <input
                  className="input w-20 py-0.5"
                  type="number"
                  step="0.5"
                  min={0}
                  value={direction.travelTimes[i] ?? 0}
                  onChange={(e) => setTravelTime(i, Number(e.target.value))}
                />
                <span>min {touched[i] ? "(edited)" : "(auto)"}</span>
              </div>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-3 flex items-center gap-2">
        <select
          className="input flex-1"
          value={pickerValue}
          onChange={(e) => setPickerValue(e.target.value)}
        >
          <option value="">Add a stop…</option>
          {allStations.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-primary"
          onClick={() => addStop(pickerValue)}
          disabled={!pickerValue}
        >
          Add
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Embed the directions editor inside RouteForm**

Update `src/ui/forms/RouteForm.tsx` to include the editor. Replace the "Directions editor comes in the next task." line with:

```typescript
import { RouteDirectionsEditor } from "./RouteDirectionsEditor";
// ...inside the form JSX, replace the placeholder text with:
<RouteDirectionsEditor route={draft} onChange={setDraft} />
```

For clarity, the full JSX return of `RouteForm` becomes:
```typescript
return (
  <form
    className="space-y-3"
    onSubmit={(e) => {
      e.preventDefault();
      if (draft) update.mutate(draft);
    }}
  >
    {/* name, color, vehicleType, avgSpeedKmh fields as before */}
    <RouteDirectionsEditor route={draft} onChange={setDraft} />
    <div className="flex gap-2 pt-2">
      <button
        type="submit"
        className="btn-primary"
        disabled={update.isPending}
      >
        Save
      </button>
      <button
        type="button"
        className="btn-danger"
        onClick={() => del.mutate({ id: draft.id })}
      >
        Delete
      </button>
    </div>
  </form>
);
```

- [ ] **Step 3: Manually verify**

```bash
pnpm dev
```

- Create two Stations (Paulista, Consolação) with real lat/lon.
- Create a Route. Add Paulista then Consolação to the outbound direction. Confirm a travel time appears in the segment between them, computed from their coordinates and the route's avgSpeed.
- Change the travel time manually. Save. Refresh. It persists.
- Add a third stop; the new segment auto-populates; the previously edited segment retains its manual value.

- [ ] **Step 4: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 5: Commit**

```bash
git add src/ui/forms
git commit -m "feat(ui): route directions editor with auto-populated travel times"
```

---

## Task 12: Basic canvas — render stations at (schematicX, schematicY)

**Files:**
- Modify: `src/ui/components/Canvas.tsx`
- Install: `reactflow`

**Interfaces:**
- Consumes: `trpc.stations.list`.
- Produces: a React Flow canvas rendering one node per Station, positioned at `(schematicX, schematicY)`, colored per `Station.type` (via a simple palette map — 3 defaults, additions welcome). Clicking a node selects it via `useSelection`. Drag is disabled.

- [ ] **Step 1: Install React Flow**

```bash
pnpm add reactflow
```

- [ ] **Step 2: Replace the Canvas placeholder**

`src/ui/components/Canvas.tsx`:
```typescript
"use client";
import { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  type Node,
  type NodeMouseHandler,
} from "reactflow";
import "reactflow/dist/style.css";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";

const typeColors: Record<string, string> = {
  metro_station: "#3b82f6",
  bus_stop: "#22c55e",
  tram_stop: "#f97316",
};

function colorFor(type: string): string {
  return typeColors[type] ?? "#9ca3af";
}

export function Canvas() {
  const stations = trpc.stations.list.useQuery();
  const { selection, select } = useSelection();

  const nodes: Node[] = useMemo(
    () =>
      (stations.data ?? []).map((s) => ({
        id: s.id,
        position: { x: s.schematicX, y: s.schematicY },
        data: { label: s.name },
        draggable: false,
        selectable: true,
        selected:
          selection?.kind === "station" && selection.id === s.id,
        style: {
          background: colorFor(s.type),
          color: "#fff",
          border: "2px solid #0a0a0a",
          borderRadius: 999,
          padding: "6px 10px",
          fontSize: 12,
        },
      })),
    [stations.data, selection],
  );

  const onNodeClick: NodeMouseHandler = (_e, node) => {
    select({ kind: "station", id: node.id });
  };

  return (
    <div className="flex-1 bg-neutral-900">
      <ReactFlow
        nodes={nodes}
        edges={[]}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        panOnDrag
        zoomOnScroll
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1} color="#1f2937" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
```

- [ ] **Step 3: Manually verify**

```bash
pnpm dev
```

- Create a couple of Stations. They appear as colored pills at (0, 0) — overlapping, which is expected because we haven't positioned them yet (Task 13 covers positioning).
- Click one — it becomes selected (StationForm opens on the right).
- Try to drag — it does not move (per the no-drag constraint).

- [ ] **Step 4: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 5: Commit**

```bash
git add src/ui/components/Canvas.tsx package.json pnpm-lock.yaml
git commit -m "feat(ui): render stations on React Flow canvas"
```

---

## Task 13: Select-and-click node positioning

**Files:**
- Modify: `src/ui/hooks/useSelection.ts` (add a `moveMode` flag)
- Modify: `src/ui/components/Canvas.tsx` (handle background clicks in move mode)
- Modify: `src/ui/forms/StationForm.tsx` (add "Move on canvas" button)

**Interfaces:**
- Consumes: existing `trpc.stations.update`.
- Produces: from the Station detail form, clicking "Move on canvas" enters `moveMode`. The next click on empty canvas area updates the selected Station's `schematicX/Y` and exits move mode.

- [ ] **Step 1: Extend the selection hook with a move-mode flag**

Update `src/ui/hooks/useSelection.ts`:
```typescript
"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

export type Selection =
  | { kind: "station"; id: string }
  | { kind: "route"; id: string }
  | null;

type Ctx = {
  selection: Selection;
  select: (s: Selection) => void;
  moveMode: boolean;
  setMoveMode: (v: boolean) => void;
};

const SelectionContext = createContext<Ctx | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(null);
  const [moveMode, setMoveMode] = useState(false);
  return (
    <SelectionContext.Provider
      value={{
        selection,
        select: (s) => {
          setSelection(s);
          setMoveMode(false);
        },
        moveMode,
        setMoveMode,
      }}
    >
      {children}
    </SelectionContext.Provider>
  );
}

export function useSelection(): Ctx {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection outside SelectionProvider");
  return ctx;
}
```

- [ ] **Step 2: Handle background clicks in Canvas when in move mode**

Update `src/ui/components/Canvas.tsx`:
```typescript
"use client";
import { useCallback, useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type NodeMouseHandler,
} from "reactflow";
import "reactflow/dist/style.css";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";

const typeColors: Record<string, string> = {
  metro_station: "#3b82f6",
  bus_stop: "#22c55e",
  tram_stop: "#f97316",
};
const colorFor = (t: string) => typeColors[t] ?? "#9ca3af";

function CanvasInner() {
  const stations = trpc.stations.list.useQuery();
  const { selection, select, moveMode, setMoveMode } = useSelection();
  const utils = trpc.useUtils();
  const rf = useReactFlow();

  const updateStation = trpc.stations.update.useMutation({
    onSuccess: () => utils.stations.list.invalidate(),
  });

  const nodes: Node[] = useMemo(
    () =>
      (stations.data ?? []).map((s) => ({
        id: s.id,
        position: { x: s.schematicX, y: s.schematicY },
        data: { label: s.name },
        draggable: false,
        selectable: true,
        selected: selection?.kind === "station" && selection.id === s.id,
        style: {
          background: colorFor(s.type),
          color: "#fff",
          border:
            selection?.kind === "station" && selection.id === s.id
              ? "2px solid #fff"
              : "2px solid #0a0a0a",
          borderRadius: 999,
          padding: "6px 10px",
          fontSize: 12,
        },
      })),
    [stations.data, selection],
  );

  const onNodeClick: NodeMouseHandler = (_e, node) => {
    select({ kind: "station", id: node.id });
  };

  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      if (!moveMode || selection?.kind !== "station") return;
      const { x, y } = rf.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const station = stations.data?.find((s) => s.id === selection.id);
      if (!station) return;
      updateStation.mutate({ ...station, schematicX: x, schematicY: y });
      setMoveMode(false);
    },
    [moveMode, selection, stations.data, rf, updateStation, setMoveMode],
  );

  return (
    <div className="flex-1 relative bg-neutral-900">
      {moveMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-blue-600 text-white text-sm px-3 py-1 rounded shadow">
          Click on the canvas to place the selected station
        </div>
      )}
      <ReactFlow
        nodes={nodes}
        edges={[]}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodesDraggable={false}
        panOnDrag={!moveMode}
        zoomOnScroll
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} size={1} color="#1f2937" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
```

- [ ] **Step 3: Add "Move on canvas" button to StationForm**

Update the button row inside `src/ui/forms/StationForm.tsx`. Just above the Save/Delete row, add:
```typescript
import { useSelection } from "@/ui/hooks/useSelection";
// ...inside the form component:
const { setMoveMode } = useSelection();
// ...inside the JSX button row:
<button
  type="button"
  className="btn-primary"
  onClick={() => setMoveMode(true)}
>
  Move on canvas
</button>
```

For clarity, the button row becomes:
```typescript
<div className="flex gap-2 pt-2">
  <button type="submit" className="btn-primary" disabled={update.isPending}>
    Save
  </button>
  <button
    type="button"
    className="btn-primary"
    onClick={() => setMoveMode(true)}
  >
    Move on canvas
  </button>
  <button
    type="button"
    className="btn-danger"
    onClick={() => del.mutate({ id: draft.id })}
  >
    Delete
  </button>
</div>
```

- [ ] **Step 4: Manually verify**

```bash
pnpm dev
```

- Select a Station. Click "Move on canvas". A banner appears at the top of the canvas.
- Click an empty spot on the canvas. The station jumps there. Banner disappears.
- Refresh — position persists.
- Confirm you cannot drag the station node (no drag by design).

- [ ] **Step 5: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 6: Commit**

```bash
git add src/ui
git commit -m "feat(ui): select-then-click station positioning on canvas"
```

---

## Task 14: Route rendering — straight lines per direction

**Files:**
- Modify: `src/ui/components/Canvas.tsx`

**Interfaces:**
- Consumes: `trpc.routes.list`.
- Produces: for every Route direction with 2+ stops, one line per consecutive station pair, drawn in the Route's color. No offset math for shared corridors (Milestone 2 adds that).

- [ ] **Step 1: Update Canvas to also fetch routes and emit edges**

Update `src/ui/components/Canvas.tsx`. Add:
- A `trpc.routes.list.useQuery()` call.
- An edges array built from every direction's stop sequence.

Modify the `CanvasInner` function to include:
```typescript
const routes = trpc.routes.list.useQuery();

const edges = useMemo(() => {
  const out: {
    id: string;
    source: string;
    target: string;
    style: React.CSSProperties;
    type?: string;
  }[] = [];
  for (const route of routes.data ?? []) {
    for (const dir of route.directions) {
      for (let i = 0; i < dir.stops.length - 1; i++) {
        const a = dir.stops[i];
        const b = dir.stops[i + 1];
        // The React Flow edge's source/target must refer to Node IDs,
        // which are Station IDs (not Stop IDs) — so use stationId.
        out.push({
          id: `${route.id}-${dir.id}-${i}`,
          source: a.stationId,
          target: b.stationId,
          style: { stroke: route.color, strokeWidth: 4 },
          type: "straight",
        });
      }
    }
  }
  return out;
}, [routes.data]);
```

Then pass `edges` to `<ReactFlow>`:
```typescript
<ReactFlow
  nodes={nodes}
  edges={edges}
  onNodeClick={onNodeClick}
  onPaneClick={onPaneClick}
  nodesDraggable={false}
  edgesFocusable={false}
  edgesUpdatable={false}
  panOnDrag={!moveMode}
  zoomOnScroll
  proOptions={{ hideAttribution: true }}
>
```

- [ ] **Step 2: Manually verify**

```bash
pnpm dev
```

- Create two Stations, position them apart on the canvas.
- Create a Route, add both Stations to its outbound direction.
- A colored straight line appears between them on the canvas.
- Move one station. The line follows.

- [ ] **Step 3: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/components/Canvas.tsx
git commit -m "feat(ui): render route segments as straight lines on canvas"
```

---

## Task 15: Route-builder mode — click stations in sequence

**Files:**
- Create: `src/ui/hooks/useRouteBuilder.ts`
- Create: `src/ui/components/RouteBuilderBanner.tsx`
- Modify: `src/ui/forms/RouteForm.tsx` (add "Build on canvas" toggle)
- Modify: `src/ui/components/Canvas.tsx` (when in build mode, station clicks append to the target direction)
- Modify: `src/ui/components/Layout.tsx` (mount the banner + build provider)

**Interfaces:**
- Consumes: `trpc.routes.byId`, `trpc.routes.update`; `useSelection`.
- Produces:
  - `RouteBuilderProvider`, `useRouteBuilder` from `@/ui/hooks/useRouteBuilder`. State: `{ target: { routeId: string; directionIdx: number } | null; setTarget: (t) => void }`.
  - When `target` is set, clicking a Station node on the canvas appends a new Stop to that direction and auto-populates the new segment's travel time using `autoTravelTimeMinutes`.

- [ ] **Step 1: Create the route-builder context**

`src/ui/hooks/useRouteBuilder.ts`:
```typescript
"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

type Target = { routeId: string; directionIdx: number } | null;

type Ctx = {
  target: Target;
  setTarget: (t: Target) => void;
};

const BuilderContext = createContext<Ctx | null>(null);

export function RouteBuilderProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<Target>(null);
  return (
    <BuilderContext.Provider value={{ target, setTarget }}>
      {children}
    </BuilderContext.Provider>
  );
}

export function useRouteBuilder(): Ctx {
  const ctx = useContext(BuilderContext);
  if (!ctx) throw new Error("useRouteBuilder outside RouteBuilderProvider");
  return ctx;
}
```

- [ ] **Step 2: Create the banner**

`src/ui/components/RouteBuilderBanner.tsx`:
```typescript
"use client";
import { trpc } from "@/ui/trpc";
import { useRouteBuilder } from "@/ui/hooks/useRouteBuilder";

export function RouteBuilderBanner() {
  const { target, setTarget } = useRouteBuilder();
  const route = trpc.routes.byId.useQuery(
    target ? { id: target.routeId } : { id: "" },
    { enabled: !!target },
  );
  if (!target) return null;
  const dirName = route.data?.directions[target.directionIdx]?.name ?? "";
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-amber-500 text-black text-sm px-3 py-1 rounded shadow flex items-center gap-3">
      Building: <b>{route.data?.name ?? "…"}</b> — direction{" "}
      <b>{dirName}</b>. Click stations in order.
      <button
        type="button"
        className="ml-2 px-2 py-0.5 bg-black/20 rounded hover:bg-black/30"
        onClick={() => setTarget(null)}
      >
        Finish
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Mount the builder provider + banner in Layout**

Update `src/ui/components/Layout.tsx`:
```typescript
"use client";
import { SelectionProvider } from "@/ui/hooks/useSelection";
import { RouteBuilderProvider } from "@/ui/hooks/useRouteBuilder";
import { ListPanel } from "./ListPanel";
import { DetailPanel } from "./DetailPanel";
import { Canvas } from "./Canvas";
import { RouteBuilderBanner } from "./RouteBuilderBanner";

export function Layout() {
  return (
    <SelectionProvider>
      <RouteBuilderProvider>
        <div className="flex h-screen w-screen overflow-hidden">
          <ListPanel />
          <div className="flex-1 relative">
            <RouteBuilderBanner />
            <Canvas />
          </div>
          <DetailPanel />
        </div>
      </RouteBuilderProvider>
    </SelectionProvider>
  );
}
```

Note: this moves the flex layout wrapping the Canvas so that the banner and the canvas share the same relative parent — the Canvas component's outer `<div>` no longer needs `relative`, but leaving it doesn't hurt.

- [ ] **Step 4: Add per-direction "Build on canvas" buttons to the directions editor**

Update `src/ui/forms/RouteDirectionsEditor.tsx`. Inside `DirectionBlock`, add a button next to the direction name input:

```typescript
import { useRouteBuilder } from "@/ui/hooks/useRouteBuilder";
// ...inside DirectionBlock props, receive: routeId: string; directionIdx: number
// (pass these from the parent RouteDirectionsEditor)
const { setTarget } = useRouteBuilder();
// ...in JSX near the name input:
<button
  type="button"
  className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800"
  onClick={() =>
    setTarget({ routeId, directionIdx })
  }
>
  Build on canvas
</button>
```

Update `RouteDirectionsEditor` to pass `routeId={route.id}` and `directionIdx={i}` down.

- [ ] **Step 5: Handle station clicks in build mode inside Canvas**

Update `onNodeClick` in `Canvas.tsx`:
```typescript
import { useRouteBuilder } from "@/ui/hooks/useRouteBuilder";
import { autoTravelTimeMinutes } from "@/domain/travel";
import { newId } from "@/domain/ids";
// ...
const { target, setTarget } = useRouteBuilder();
const routeByIdMutation = trpc.routes.update.useMutation({
  onSuccess: () => utils.routes.list.invalidate(),
});
const routes = trpc.routes.list.useQuery();

const onNodeClick: NodeMouseHandler = (_e, node) => {
  if (target) {
    const route = routes.data?.find((r) => r.id === target.routeId);
    const station = stations.data?.find((s) => s.id === node.id);
    if (!route || !station) return;
    const directions = route.directions.map((d, i) => {
      if (i !== target.directionIdx) return d;
      const nextStops = [...d.stops, { id: newId(), stationId: station.id }];
      const nextTimes = [...d.travelTimes];
      if (d.stops.length > 0) {
        const prev = stations.data?.find(
          (s) => s.id === d.stops[d.stops.length - 1].stationId,
        );
        if (prev) {
          nextTimes.push(
            autoTravelTimeMinutes(prev, station, route.avgSpeedKmh),
          );
        } else {
          nextTimes.push(0);
        }
      }
      return { ...d, stops: nextStops, travelTimes: nextTimes };
    });
    routeByIdMutation.mutate({ ...route, directions });
    return;
  }
  select({ kind: "station", id: node.id });
};
```

- [ ] **Step 6: Manually verify**

```bash
pnpm dev
```

- Create 3 Stations at distinct canvas positions.
- Create a Route. In its directions editor, click "Build on canvas".
- The amber banner appears. Click the 3 Stations in the desired order on the canvas.
- Segments appear as you go. Click "Finish".
- Open the Route's directions editor — the three stops are there with auto-computed travel times.

- [ ] **Step 7: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 8: Commit**

```bash
git add src/ui
git commit -m "feat(ui): route builder mode — click stations to append to direction"
```

---

## Task 16: Localhost-only-write middleware + tests

**Files:**
- Create: `src/middleware.ts`
- Create: `tests/middleware.test.ts`

**Interfaces:**
- Consumes: nothing at runtime beyond Next.js's `NextRequest` / `NextResponse`.
- Produces: an edge middleware that returns 403 for any non-`GET`/`HEAD` request whose `Host` header does not resolve to localhost. All other requests pass. Only applied to `/api/*` routes.

- [ ] **Step 1: Write the failing test**

`tests/middleware.test.ts`:
```typescript
import { describe, it, expect } from "vitest";
import { middleware } from "@/middleware";
import { NextRequest } from "next/server";

function make(method: string, host: string): NextRequest {
  return new NextRequest(new Request("http://" + host + "/api/trpc/hello", {
    method,
    headers: { host },
  }));
}

describe("localhost-only-write middleware", () => {
  it("allows GET from localhost", async () => {
    const res = await middleware(make("GET", "localhost:3000"));
    expect(res.status).toBe(200);
  });

  it("allows GET from remote host", async () => {
    const res = await middleware(make("GET", "example.com"));
    expect(res.status).toBe(200);
  });

  it("allows POST from localhost", async () => {
    const res = await middleware(make("POST", "localhost:3000"));
    expect(res.status).toBe(200);
  });

  it("allows POST from 127.0.0.1", async () => {
    const res = await middleware(make("POST", "127.0.0.1:3000"));
    expect(res.status).toBe(200);
  });

  it("rejects POST from remote host", async () => {
    const res = await middleware(make("POST", "example.com"));
    expect(res.status).toBe(403);
  });

  it("rejects PATCH from remote host", async () => {
    const res = await middleware(make("PATCH", "example.com"));
    expect(res.status).toBe(403);
  });

  it("rejects DELETE from remote host", async () => {
    const res = await middleware(make("DELETE", "example.com"));
    expect(res.status).toBe(403);
  });
});
```

- [ ] **Step 2: Run the failing test**

```bash
pnpm test --run tests/middleware.test.ts
```

Expected: FAIL — module `@/middleware` cannot be resolved.

- [ ] **Step 3: Implement the middleware**

`src/middleware.ts`:
```typescript
import { NextRequest, NextResponse } from "next/server";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function isLocalhostHost(host: string | null): boolean {
  if (!host) return false;
  // Strip port; allow IPv6 forms `[::1]:3000`.
  const bare = host.replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return (
    bare === "localhost" ||
    bare === "127.0.0.1" ||
    bare === "::1" ||
    bare === "0.0.0.0"
  );
}

export function middleware(req: NextRequest): NextResponse {
  if (READ_METHODS.has(req.method)) return NextResponse.next();
  if (isLocalhostHost(req.headers.get("host"))) return NextResponse.next();
  return new NextResponse("forbidden: writes only from localhost", {
    status: 403,
  });
}

export const config = {
  matcher: ["/api/:path*"],
};
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm test --run tests/middleware.test.ts
```

Expected: all 7 pass.

- [ ] **Step 5: Manually verify locally**

```bash
pnpm dev
```

Confirm the app still works: create a Station via the UI. That's a `POST` to `/api/trpc/stations.create` from `localhost` and should succeed.

Then, from another terminal, simulate a non-localhost host header:
```bash
curl -i -X POST -H 'host: example.com' \
  http://localhost:3000/api/trpc/stations.create \
  -d '{}'
```

Expected: HTTP 403 with body `forbidden: writes only from localhost`.

- [ ] **Step 6: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/middleware.ts tests/middleware.test.ts
git commit -m "feat(security): localhost-only-write middleware for /api/*"
```

---

## Milestone 1 verification

Once all 16 tasks are complete, verify the whole milestone works end-to-end:

- [ ] `pnpm typecheck` passes
- [ ] `pnpm test --run` passes (5 station-router + 4 route-router + 7 middleware + 8 travel = 24 tests total)
- [ ] `pnpm build` succeeds
- [ ] Manual: create 3 Stations with real São Paulo coordinates, position them on the canvas, create a Route with two directions, populate each direction with stops via "Build on canvas", confirm segments render in the route's color, confirm auto-populated travel times are sensible.
- [ ] Manual: from a second terminal, `curl -X POST -H 'host: example.com' http://localhost:3000/api/trpc/stations.create -d '{}'` returns 403.
- [ ] `git log --oneline` shows 16 clean commits, one per task.

---

## Self-review

**Spec coverage** (against `plans/metro-builder-prd.md`):

- ✅ US1 (create Station): Tasks 6, 9
- ✅ US2 (create Route with basic props): Tasks 7, 10
- ✅ US3 (add Stops to directions in order): Task 11 (via editor) + Task 15 (via canvas)
- ✅ US4 (auto-populated travel times): Tasks 5, 11, 15
- ✅ US5 (hand-edit travel times): Task 11
- ⛔ US6 (schedule as headway/explicit windows): deferred to Milestone 2 — types are defined (Task 4) and stored (Task 7) but no editor UI.
- ⛔ US7 (create Transfers): deferred to Milestone 2 — types + collection exist (Task 4, Task 6 collection typing) but no router/UI.
- ✅ US8 (select-and-click positioning, no drag): Task 13
- ⛔ US9 (parallel offset bundling): deferred to Milestone 2 — Task 14 draws straight overlapping lines.
- ⛔ US10 (timesheet poster): deferred to Milestone 2 — no schedule expansion or timesheet computation in Milestone 1.
- ⛔ US11 (deployed URL, read-only for public): deferred — Vercel + Atlas deployment is Milestone 3.
- ✅ US12 (writes rejected outside localhost): Task 16

Deferrals are intentional per the Milestone 1 scope declared at the top and are called out explicitly. No user story is silently skipped.

**Implementation decisions from the PRD:**

- ✅ Two-level station model — Stop has `stationId` (Task 4)
- ✅ Routes first-class, segments derived — Task 14 derives edges from RouteDirection.stops[]
- ⛔ Transfers first-class — types defined (Task 4), no router/UI yet
- ✅ One Route with two directions — routeSchema.directions is `min(1).max(2)`
- ✅ Per-direction parallel travelTimes with auto-defaults + hand editing — Tasks 5, 11
- ✅ Discriminated-union schedule windows — types defined (Task 4), no editor yet
- ✅ Schema in TypeScript — all types in `src/domain/types.ts`
- ✅ Schematic-primary canvas — Task 12; no geo view (deferred)
- ⛔ Parallel offset bundling — deferred to Milestone 2
- ✅ No drag interactions anywhere — nodesDraggable=false, all reordering via up/down
- ✅ Three synchronized panels with selection context — Task 8
- ✅ Next.js + tRPC + MongoDB stack — Tasks 1, 2, 3
- ✅ MONGODB_URI env var switches local/deployed — Task 2
- ⛔ Vercel deployment — Milestone 3
- ✅ Localhost-only-write middleware — Task 16

**Placeholder scan:** no "TBD", "fill in details", or "handle edge cases" — every step contains actual content. Task 11's manual editor override logic is fully coded in step 1 rather than punted.

**Type consistency:**
- `stationsCollection`/`routesCollection`/`transfersCollection` are named consistently across Tasks 2, 6, 7.
- `newId()` from `@/domain/ids` used consistently.
- tRPC procedure names (`list`, `byId`, `create`, `update`, `delete`) match across stations (Task 6), routes (Task 7), and UI callers (Tasks 9, 10, 11, 15).
- `useSelection` / `Selection` shape stable from Task 8 through Task 13.
- `useRouteBuilder` / `target` shape stable within Task 15.
- Canvas edge `source`/`target` correctly reference Station IDs (which are the React Flow Node IDs), *not* Stop IDs — called out explicitly in Task 14 to prevent confusion.

**Known simplifications documented:**
- Task 11's "touched" tracker for travel-time overrides is local component state, not persisted. This is deliberate — persisting override flags in the DB is Milestone 2 territory; Milestone 1 accepts that reordering stops loses manual overrides.
- Task 14 draws straight overlapping lines when routes share segments. Milestone 2 replaces this with parallel offset math.
