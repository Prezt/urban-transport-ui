import { z } from "zod";

// --- ids ---
export type StationId = string;
export type RouteId = string;
export type StopId = string;

// --- Station ---
export const stationSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  neighborhood: z.string().default(""),
  address: z.string().default(""),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  type: z.string().default(""),
  schematicX: z.number().default(0),
  schematicY: z.number().default(0),
});
export type Station = z.infer<typeof stationSchema>;

// --- Stop (a route's presence at a Station) ---
export const stopSchema = z.object({
  id: z.string(),
  stationId: z.string(),
  platform: z.string().optional(),
});
export type Stop = z.infer<typeof stopSchema>;

// --- RouteDirection ---
// Constraint (enforced in editor code, not schema): travelTimes.length === max(0, stops.length - 1).
// stops / travelTimes / schedule are all empty in Slice 4; populated in Slices 5–7.
export const routeDirectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  stops: z.array(stopSchema).default([]),
  travelTimes: z.array(z.number().min(0)).default([]),
  schedule: z.array(z.unknown()).default([]),
});
export type RouteDirection = z.infer<typeof routeDirectionSchema>;

// --- Route ---
export const routeSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a 6-digit hex color"),
  vehicleType: z.string().default(""),
  avgSpeedKmh: z.number().positive().default(30),
  directions: z.array(routeDirectionSchema).min(1).max(2),
});
export type Route = z.infer<typeof routeSchema>;
