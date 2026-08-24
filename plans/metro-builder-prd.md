# PRD: METRO BUILDER

## Problem Statement

I want to model my city's public-transport network — every metro station, tram stop, bus stop, and the lines that connect them — in a form that is both **visually faithful** (looks like a real transit map) and **queryable** (I can ask "how many vehicles pass this stop between 08:00 and 09:00?"). No off-the-shelf tool does both: transit-map editors are drawing tools that don't understand schedules, and GTFS-based tools handle schedules but produce cluttered geographic renderings, not the schematic diagrams the general public actually reads.

The project also needs to be **something I keep extending for years** — new property fields, new entity types, new visualizations — without fighting a rigid schema. It should be usable by professionals or educators eventually, but the primary user is me.

## Solution

A local-first web app (accessible from a deployed URL as a read-only mirror) with three synchronized panels:

1. **List panel** — searchable, editable tables of Stations, Routes, and Transfers.
2. **Schematic canvas** — the main visual surface; the network drawn in the classic transit-diagram style with parallel offset lines for shared corridors.
3. **Detail panel** — form editor for the currently selected entity.

Data is stored in MongoDB. The schema lives in TypeScript so extending it is a code change, not a config change. Timesheets (per-stop, per-day-type minute-mark tables like a real BVG stop poster) are computed on demand from the underlying Route schedules + travel times.

## User Stories

1. As the city modeler, I want to create a **Station** with a name, address, neighborhood, lat/lon, and type, so that I can place a physical location in the network.
2. As the city modeler, I want to create a **Route** with a name, color, vehicle type, and average speed, so that I can define a transit line's identity and visual treatment.
3. As the city modeler, I want to add **Stops** to a Route's outbound and inbound directions in order (each Stop belonging to a Station), so that I can define the physical path a line takes.
4. As the city modeler, I want travel times between consecutive Stops in a Route to be **auto-populated** from the great-circle distance and the Route's average speed, so that I get a plausible starting timetable without manual entry.
5. As the city modeler, I want to **hand-edit any travel time** to override the auto-populated value, so that the model converges to real observed durations over time.
6. As the city modeler, I want to define a Route direction's **schedule** as a sequence of windows (each either a headway "every N minutes from HH:MM to HH:MM" or an explicit list of departure times), scoped by day type (weekday/Saturday/Sunday-holiday), so that I can accurately represent both regular high-frequency service and sparse low-frequency service.
7. As the city modeler, I want to create **Transfers** between two Stops (typically within the same Station or between adjacent Stations) with a walk time and a Free/Paid payment property, so that I can model the transfer network riders actually experience.
8. As the city modeler, I want to **position Station nodes on the schematic canvas by selecting a node and clicking the target location** (no drag), so that I can make the diagram readable without imprecise dragging gestures.
9. As the city modeler, I want the canvas to **auto-render multiple Routes sharing a corridor as parallel offset lines** in each Route's color, so that every line remains traceable end-to-end and the map looks like real transit maps.
10. As the city modeler, I want to open a Station and see its **timesheet poster**: for each day type, a table of hours × minute-marks showing when each Route direction departs from this Station, so that I can produce and reason about output that matches what riders see at a real stop.
11. As a visitor to the deployed URL, I want to **view** the network and timesheets in read-only mode, so that I can share the city model publicly.
12. As the city modeler, I want **all edits to be rejected unless my request originates from localhost**, so that the deployed URL cannot be used to modify my data even without an auth system.

## Implementation Decisions

### Domain model

- **Two-level station/stop model.** A `Station` is a physical facility; a `Stop` is one Route's presence at a Station. `Stop.stationId` links back. Rationale: transfers within an interchange (Line 4 → Line 2 platform walk) can only carry realistic walk-time and payment properties if the platforms are distinct entities.
- **Routes are first-class; segments are derived.** Route directions carry an ordered `stops` array. The graph edges shown on the map are computed as consecutive pairs within each direction. No `Segment` entity is stored.
- **Transfers are first-class.** They are the only edges drawn independently of Routes.
- **One Route with explicit outbound and inbound directions** (each an ordered stop list with its own travel times and schedule). Loops are represented as a single direction whose first and last stop are the same. Matches GTFS `direction_id` semantics.
- **Travel times: per-direction parallel array.** `RouteDirection.travelTimes[i]` is minutes from `stops[i]` to `stops[i+1]`. Auto-defaulted from great-circle distance divided by `Route.avgSpeedKmh`; user-editable.
- **Schedules: discriminated-union windows.** `RouteDirection.schedule` is an array of windows, each either `{ kind: 'headway', dayType, start, end, headwayMinutes, offsetMinutes }` or `{ kind: 'explicit', dayType, times[] }`. Windows compose freely within a direction.
- **Day types.** Enum: weekday / Saturday / Sunday-holiday. Calendar exceptions (e.g. Christmas Eve → Saturday schedule) are deferred to a small `CalendarOverride { date, dayType }` collection added when the first real case arises.

### Extensibility

- **Schema lives in TypeScript types and React components.** Adding a property is a code change, not a runtime configuration. No schema editor UI. No config-file-driven schema. Rationale: the sole primary user is also the developer; a config layer adds complexity that pays off only with non-developer editors.
- `Station.type` and `Route.vehicleType` start as small string unions (empty at project start) and grow via code edits as new modes are introduced.

### Rendering

- **Schematic-primary canvas.** Positions are stored in a separate `Station.schematicX/schematicY` pair, independent of geographic lat/lon. Rendering uses a React canvas library (React Flow or equivalent).
- **Parallel offset lines for route bundling.** When multiple Route directions traverse the same Station pair, the renderer computes perpendicular offsets and draws one line per route, sorted by optional `Route.renderPriority` or a stable id fallback. No manual per-shared-segment layout.
- **Geographic view is a later toggle**, built over Leaflet or MapLibre with the same data.

### Interaction model

- **No drag interactions anywhere.** Positioning, route sequencing, and transfer creation all use select-then-click. A Route-building mode is entered from the Route detail panel; the user then clicks Stations on the canvas in order and confirms with an explicit finish action.
- **Three synchronized panels**: list (left), canvas (center), detail form (right). Selecting an entity in any panel selects it everywhere.

### Stack

- **Next.js (App Router)** for the full-stack shell.
- **tRPC** for the API layer, so end-to-end types flow from the MongoDB collection schemas through to React Query hooks with no OpenAPI or manual type synchronization.
- **MongoDB** as the datastore. Local development connects to a Docker container (`mongodb://localhost:27017`); deployed instance connects to a MongoDB Atlas free-tier cluster. The two are selected by the `MONGODB_URI` environment variable — no code path branches.
- **Deployment target: Vercel**, with git-push auto-deploy.

### Access model

- **No user auth.** A middleware inspects each request: `GET` requests always pass; non-`GET` requests are only accepted when the `Host` header identifies as localhost. Effect: the deployed URL is read-only for the public; the same URL becomes fully editable when accessed from `localhost:3000` during development against the same Atlas database.
- This is not defense-in-depth. Atlas connection-string hygiene (never committed, never exposed in `NEXT_PUBLIC_*` vars) is the actual security boundary.

## Testing Decisions

- **Prioritize testing timesheet computation**, because it composes multiple data structures (Route directions, travel times, ScheduleWindow union, day-type filtering) and any bug produces plausible-looking-but-wrong posters that are hard to spot by eye. Table-driven unit tests over hand-crafted small networks with known expected output.
- **Test the localhost-only-write middleware** with request fixtures for both allowed (`GET` from anywhere; non-`GET` from `localhost`) and rejected (`POST` from non-localhost) cases. This is the entire security model.
- **Test route-bundling offset math** — given a set of Route directions traversing a Station pair, the offsets should be stable, deterministic, and non-overlapping. Property-based tests are a good fit.
- **Do not aggressively unit-test the tRPC layer**; treat it as a thin binding to the domain functions and let integration tests through the UI catch wiring bugs.
- **Test external behavior, not implementation details.** Tests should call the timesheet-generation function with a Network and assert on the output structure, not inspect intermediate arrays.
- **Prior art**: none — this is a greenfield repo. Establish patterns as the first tests land.

## Out of Scope

- **GTFS import.** Deferred to a possible phase 2. v1 builds the network by hand.
- **OpenStreetMap import.** Same as above.
- **Real-time vehicle animation or simulation.** No moving-vehicle rendering; timesheets are computed statically.
- **Multi-user editing, accounts, permissions.** Single-user via the localhost-write model.
- **Geographic (map-tile) view.** Data model preserves lat/lon, but the geo-view rendering is a later addition.
- **Schema-editor UI, config-file-driven schema, plugin system.** All extensibility is source-code extensibility.
- **Per-mode visibility toggle** (e.g. hide buses at high zoom). Added later if maps get crowded.
- **Per-route offset tuning UI.** Route-bundling offset order derives from `renderPriority` or id; no interactive re-ordering tool in v1.
- **Route bundling display styles other than parallel offset lines** (color-stripe, badges, layered toggles).
- **Calendar exception UI.** `CalendarOverride` collection added when first needed; no dedicated editor.
- **Vehicle fleet, dwell time modeling, per-stop halt duration.** Travel times bundle any dwell into the segment-to-segment number.
- **Simulation-based schedules** (compute schedule from vehicle count and cycle time). Schedules are declared, not simulated.

## Further Notes

- **Target city** is unspecified in this PRD but presumed to be a real city the author knows well.
- **First milestone gate** (recommended): the smallest end-to-end slice that exercises the whole stack — create a Station, create a Route with two Stations and a Route direction, see the segment rendered on the canvas. Everything else (schedules, transfers, timesheets, bundling) layers on afterwards.
- **The schedule-per-window model is deliberately over-general** for v1 use, because Q8 established that even a single Route (e.g. BVG Tram 50) needs both headway and explicit forms within the same day. Simpler models would need retrofitting.
- **The `avgSpeedKmh` field on Route is a UX default**, not a domain property — the source of truth for travel time is always `RouteDirection.travelTimes`. Consider hiding it in an "advanced" section of the Route form once auto-defaults have been populated.
- **Open question**: does `Route.color` default from `Route.vehicleType`, or is it always chosen per-route? (E.g. all metros not defaulting to blue.) Punting to first use.
- **Open question**: what is the terminal/end-of-line UX for a Route direction whose first stop equals its last stop (loop lines)? Rendering handles this fine; the *editor* needs a rule (must the loop be closed explicitly?).
