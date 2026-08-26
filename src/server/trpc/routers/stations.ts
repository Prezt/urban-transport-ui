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
    const station: Station = { id: newId(), ...input };
    await col.insertOne({ ...station });
    return station;
  }),

  update: publicProcedure.input(stationSchema).mutation(async ({ input }) => {
    const col = await stationsCollection();
    await col.replaceOne({ id: input.id }, { ...input }, { upsert: false });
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
