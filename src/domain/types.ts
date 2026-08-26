import { z } from "zod";

export type StationId = string;

export const stationSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
});
export type Station = z.infer<typeof stationSchema>;
