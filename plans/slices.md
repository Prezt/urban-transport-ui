# METRO BUILDER — Vertical Slices

**Parent PRD:** `plans/metro-builder-prd.md`

Each slice is a **tracer bullet**: a thin end-to-end path through schema → API → UI → tests. A completed slice is demoable on its own. Order below is data-model-first, visualization-second — you get the full analytical value of the tool (routes, schedules, timesheets) before any canvas rendering lands.

---

## Slice 1 — Infrastructure

**Type:** HITL — first infrastructure cut; user validates the stack (Next.js + TS + Tailwind + Vitest + Docker MongoDB) before any app code lands.

**What ships:**
- Repo scaffold: `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore` (includes `.superpowers/`), `postcss.config.mjs`, `vitest.config.ts`, `src/app/{layout,page}.tsx`, `src/app/globals.css`
- Toolchain: Next.js 15, TypeScript strict, Tailwind CSS 4, Vitest 2, pnpm
- MongoDB via `docker-compose.yml` (mongo:7, volume mount, port 27017)
- Env config: `.env.example` + `.env.local`
- Connection singleton at `src/server/db/mongo.ts`
- Placeholder typed collection accessors
- Vitest smoke test using `mongodb-memory-server` (ping succeeds)

**Demo:** `docker compose up -d && pnpm test smoke` → prints `mongo ok`; `pnpm dev` shows a blank Tailwind-styled page.

**Blocked by:** none.

**User stories:** none directly.

---

## Slice 2 — Next.js + tRPC + minimal Station CRUD (tracer)

**Type:** HITL — first end-to-end app cut; user validates tRPC wiring works.

**What ships:**
- tRPC server + Next.js route handler + React tRPC client with `httpBatchLink` + `superjson`
- Providers component wrapping the app
- Minimal Station schema `{ id, name }`
- `stations.list` + `stations.create` procedures
- Trivial UI: text input + list
- Vitest that round-trips through the router

**Demo:** type "Paulista" → Create → appears in list → refresh → persists.

**Blocked by:** Slice 1.

**User stories:** US1 (partial — name only).

---

## Slice 3 — Full Station properties + detail form

**Type:** AFK.

**What ships:**
- Station schema extended with `neighborhood`, `address`, `lat`, `lon`, `type`, `schematicX`, `schematicY` (positions default 0)
- `stations.byId`, `stations.update`, `stations.delete` procedures
- Two-panel layout (list left, detail right); center placeholder for future canvas
- Detail form for all fields
- Selection context (list ↔ detail sync)
- Test: schema round-trip covering every field

**Demo:** "+ New" → fill in all fields → Save → refresh → persists → Delete → gone.

**Blocked by:** Slice 2.

**User stories:** US1 (full).

---

## Slice 4 — Route CRUD (basic form, no directions)

**Type:** AFK.

**What ships:**
- Route schema (`name`, `color`, `vehicleType`, `avgSpeedKmh`, empty `directions[]` — added in Slice 5)
- CRUD tRPC router
- Route list panel (adds a second section below Stations in the left panel)
- Route detail form: name / color picker / vehicleType / avgSpeedKmh
- Test: Route CRUD round-trip

**Demo:** create Route "Line 4 — Yellow" (color #ffcc00, metro, 40 km/h) → Save → refresh → persists → Delete works.

**Blocked by:** Slice 3.

**User stories:** US2.

---

## Slice 5 — Route directions editor: add/remove/reorder stops

**Type:** AFK.

**What ships:**
- `RouteDirection.stops[]` populated via a Station-picker dropdown
- Nested UI in the Route detail form: for each direction (outbound / inbound), a list of stops with add / remove / up-down reorder (no drag)
- No travel times yet (blank column) — added in Slice 6
- No schedules yet — added in Slice 7
- Test: adding/removing/reordering stops persists to Mongo

**Demo:** on the Line 4 from Slice 4, add Station A, B, C in order → visible as ordered list → reorder → remove B → save → refresh → order persists.

**Blocked by:** Slice 4.

**User stories:** US3 (list-based flow).

---

## Slice 6 — Auto-populated travel times + hand-edit

**Type:** AFK.

**What ships:**
- Haversine helper (`haversineKm`, `autoTravelTimeMinutes`) with unit tests
- `RouteDirection.travelTimes[]` maintained by the editor
- On structural change (add / remove / reorder), untouched slots are recomputed from Haversine × `avgSpeedKmh`
- Manual override input per segment; touched slots preserved across subsequent structural changes
- Test: table-driven Haversine cases (identical, real São Paulo distance, symmetry, NYC→LA)

**Demo:** on the Line 4 stops from Slice 5, travel times auto-populate → change one manually → add a new stop → the added segment auto-populates; the manually-edited one persists → refresh → all values persist.

**Blocked by:** Slice 5.

**User stories:** US4, US5.

---

## Slice 7 — Schedule editor (headway + explicit windows)

**Type:** AFK.

**What ships:**
- `RouteDirection.schedule[]` populated (discriminated union: `headway | explicit`), scoped by day type (weekday / Saturday / Sunday+holiday)
- Nested UI: schedule editor per direction with a list of windows, "Add window" → pick kind → fill fields
- Delete window; edit any field
- No timesheet computation yet — that's Slice 8
- Test: schedule schema round-trip through Route CRUD

**Demo:** on Line 4, add a headway window `weekday 06:00–20:00 every 10 min offset :02` and an explicit window `weekday [05:42]` → Save → refresh → both persist.

**Blocked by:** Slice 6.

**User stories:** US6 (data + editor, no viewer yet).

---

## Slice 8 — Timesheet computation (pure function + tests)

**Type:** AFK.

**What ships:**
- Pure `timesheet(network, stationId, dayType)` function: for every RouteDirection touching that station, walk each ScheduleWindow, shift by cumulative `travelTimes` from origin to that stop, bucket resulting times by hour
- No UI yet (poster is Slice 9)
- Table-driven tests: headway-only line, explicit-only line, mixed windows, station served by two lines

**Demo:** `pnpm test timesheet` → all cases pass; deliverable is the tested pure function, ready to be consumed by Slice 9.

**Blocked by:** Slice 7.

**User stories:** US10 (data-only; poster UI in Slice 9).

---

## Slice 9 — Timesheet poster UI

**Type:** AFK.

**What ships:**
- Timesheet poster component: hours-down × day-types-across grid, cells hold minute-marks
- Station detail panel gains a "Timesheet" tab that fetches + renders the poster for the current station
- Uses `trpc.timesheet.byStation({ stationId })` (thin wrapper around the pure function)

**Demo:** open Station C's Timesheet tab → weekday column shows `02 12 22 32 42 52` starting at the hour when Line 4 reaches C. Full analytical tool functional without any map.

**Blocked by:** Slice 8.

**User stories:** US10 (viewer).

---

## Slice 10 — Canvas: render stations as nodes

**Type:** AFK.

**What ships:**
- React Flow installed; canvas replaces the center placeholder in the layout
- One node per Station at `(schematicX, schematicY)`, colored per `Station.type`
- Drag disabled (`nodesDraggable={false}`)
- Clicking a node selects it via shared selection context; list ↔ canvas sync
- Background grid + zoom/pan (React Flow defaults)

**Demo:** open the app → nodes appear on the canvas at (0,0), overlapping → clicking a node opens its detail form → selection stays in sync between panels.

**Blocked by:** Slice 3.

**User stories:** US8 (partial — render only).

---

## Slice 11 — Select-and-click positioning

**Type:** AFK.

**What ships:**
- Selection context extended with `moveMode`
- "Move on canvas" button in the Station detail form → sets `moveMode`
- Canvas banner: "Click to place the selected station"
- Next pane click writes `schematicX/Y` via `stations.update` and clears `moveMode`
- Pan disabled while in move mode

**Demo:** select a Station → "Move on canvas" → banner appears → click a canvas spot → node jumps → refresh → position persists.

**Blocked by:** Slice 10.

**User stories:** US8 (full).

---

## Slice 12 — Route segments on canvas (view only)

**Type:** AFK.

**What ships:**
- For every RouteDirection with 2+ stops, render one straight colored line per consecutive Station pair
- No bundling (overlaps OK — Slice 16 handles that)
- No interaction yet (builder mode is Slice 13)

**Demo:** with a Line 4 that already has stops from Slices 5–6 and stations positioned via Slice 11, colored line segments appear connecting them on the canvas.

**Blocked by:** Slice 5 (route stops) AND Slice 11 (positioned canvas).

**User stories:** US3 (canvas rendering).

---

## Slice 13 — Route-builder mode (click stations to append)

**Type:** AFK.

**What ships:**
- Route-builder context (`useRouteBuilder`) + banner component
- Per-direction "Build on canvas" button in the directions editor → sets builder target
- While builder target set: clicking a Station node appends a Stop with auto-populated travel time
- "Finish" button on the banner exits builder mode

**Demo:** with a route from Slice 5, click "Build on canvas" for the outbound direction → click 3 stations in order → segments and travel times appear as you go → click Finish → persists.

**Blocked by:** Slice 12.

**User stories:** US3 (alternative canvas flow).

---

## Slice 14 — Transfers: CRUD + form (no canvas rendering)

**Type:** AFK.

**What ships:**
- `Transfer` entity + CRUD tRPC router
- "Transfers" section added to the left list panel
- Transfer detail form: `fromStopId` picker, `toStopId` picker (both scoped to Stops that exist across current routes), `walkTimeMinutes`, `payment` (Free/Paid)
- Test: Transfer CRUD round-trip

**Demo:** create a Free transfer between Line 4's Stop-at-Paulista and Line 2's Stop-at-Paulista with 3-min walk → save → visible in transfers list → edit works → delete works.

**Blocked by:** Slice 5 (stops exist from Route directions).

**User stories:** US7 (partial — data + form).

---

## Slice 15 — Transfer rendering on canvas

**Type:** AFK.

**What ships:**
- Dashed line rendered on the canvas between the Stations of each Transfer's two Stops
- Selecting a transfer edge highlights it and opens its detail form

**Demo:** with a transfer created in Slice 14, a dashed line appears on the canvas connecting the two involved Stations; clicking it opens the transfer detail form.

**Blocked by:** Slice 11 (canvas positioning) AND Slice 14 (transfer data).

**User stories:** US7 (full).

---

## Slice 16 — Parallel-offset bundling for shared corridors

**Type:** AFK.

**What ships:**
- Pure `bundleOffsets(routesTouchingSegment, priorityFn) → { routeId → offsetPx }` function
- Wired into canvas edge rendering; each edge is offset perpendicular to the segment by its bundle position
- Optional `Route.renderPriority: number` for tie-breaking; stable id-based fallback
- Property-based tests: offsets deterministic, non-overlapping, symmetric across route ordering

**Demo:** two routes sharing `A → B → C` render as two parallel colored lines per segment, not one stack of overlapping strokes.

**Blocked by:** Slice 12 (segments rendered) — can run parallel with 13, 14, 15.

**User stories:** US9.

---

## Slice 17 — Localhost-only-write middleware + Vercel/Atlas deploy

**Type:** HITL — deployment requires interactive account setup (Vercel signup, Atlas cluster provisioning, env var config in dashboard).

**What ships:**
- `src/middleware.ts` matcher on `/api/*`: passes `GET`/`HEAD`/`OPTIONS`; passes any method when `Host` resolves to localhost / 127.0.0.1 / ::1; else 403
- Vitest suite: GET-from-remote (pass), POST-from-localhost (pass), POST-from-remote (403), PATCH/DELETE-from-remote (403)
- Vercel project linked, `MONGODB_URI` env set to Atlas free-tier connection string, deployed
- Verified: public URL loads read-only; local dev against the same Atlas URI edits normally

**Demo:** deployed URL opens on your phone (read-only). Locally, `curl -H 'host: example.com' -X POST http://localhost:3000/api/trpc/stations.create -d '{}'` returns 403.

**Blocked by:** any of Slices 3–16. Practically: recommended after Slice 9 (data + timesheet fully functional).

**User stories:** US11, US12.

---

## Dependency graph

```
   Slice 1 (infra)
      │
   Slice 2 (Next.js + minimal tracer)
      │
   Slice 3 (Full Station props)
      ├────────────────────┐
      │                     │
   [Data thread]        [Viz thread]
   Slice 4              Slice 10 (canvas render)
   (Route CRUD)             │
      │                Slice 11 (positioning)
   Slice 5                  │
   (Directions/stops)       │
      │                     │
   Slice 6                  │
   (Travel times)           │
      │                     │
   Slice 7                  │
   (Schedule editor)        │
      │                     │
   Slice 8   ← blocks 9     │
   (Timesheet compute)      │
      │                     │
   Slice 9  (Poster UI)     │
                            │
                       [Convergence — need both threads]
                        Slice 12 (Segments on canvas)  needs 5 + 11
                        Slice 14 (Transfer CRUD)       needs 5
                        Slice 15 (Transfer on canvas)  needs 11 + 14
                        Slice 13 (Route-builder mode)  needs 12
                        Slice 16 (Bundling)            needs 12

   Slice 17 (deploy) — flexible, recommend after Slice 9
```

- **Data thread (4–9)** delivers the analytical tool without ever needing the canvas.
- **Viz thread (10–11)** delivers a basic map that lets you position stations spatially.
- **Convergence slices (12, 13, 14, 15, 16)** each need pieces from both threads.
- **Parallelism after Slice 3:** you can advance the data thread (4→5→6→7→8→9) and the viz thread (10→11) independently. They only need to synchronize at Slice 12.

---

## Notes on granularity

At 17 slices, most AFK slices are small enough that an agent can complete them end-to-end in one sitting without mid-slice check-ins. If any still feel too big when it comes time to open an issue, they can be split further at that point.
