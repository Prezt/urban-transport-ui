import { z } from "zod";
import { router, publicProcedure } from "@/server/trpc/init";
import { routesCollection } from "@/server/db/collections";
import { routeSchema, type Route } from "@/domain/types";
import { newId } from "@/domain/ids";

const createInput = routeSchema.omit({ id: true });

export const routesRouter = router({
  list: publicProcedure.query(async () => {
    const col = await routesCollection();
    const docs = await col.find({}, { projection: { _id: 0 } }).toArray();
    return docs as Route[];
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
    const route: Route = { id: newId(), ...input };
    await col.insertOne({ ...route });
    return route;
  }),

  update: publicProcedure.input(routeSchema).mutation(async ({ input }) => {
    const col = await routesCollection();
    await col.replaceOne({ id: input.id }, { ...input }, { upsert: false });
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
