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
