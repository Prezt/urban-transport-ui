import { z } from "zod";

export type StationId = string;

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
