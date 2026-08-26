import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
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
  it("list is empty initially", async () => {
    const caller = createCaller({});
    expect(await caller.stations.list()).toEqual([]);
  });

  it("create then list round-trips through the router", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create({ name: "Paulista" });
    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Paulista");

    const list = await caller.stations.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(created);
  });
});
