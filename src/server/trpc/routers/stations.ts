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

  create: publicProcedure.input(createInput).mutation(async ({ input }) => {
    const col = await stationsCollection();
    const station: Station = { id: newId(), ...input };
    await col.insertOne({ ...station });
    return station;
  }),
});
