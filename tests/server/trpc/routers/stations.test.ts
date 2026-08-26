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

const paulista = {
  name: "Paulista",
  neighborhood: "Bela Vista",
  address: "Av. Paulista",
  lat: -23.5613,
  lon: -46.6553,
  type: "metro_station",
  schematicX: 12,
  schematicY: -8,
};

describe("stations router", () => {
  it("list is empty initially", async () => {
    const caller = createCaller({});
    expect(await caller.stations.list()).toEqual([]);
  });

  it("create → list round-trips every field", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create(paulista);
    expect(created.id).toBeTruthy();
    expect(created).toMatchObject(paulista);

    const list = await caller.stations.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(created);
  });

  it("byId returns the created station", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create(paulista);
    const found = await caller.stations.byId({ id: created.id });
    expect(found).toEqual(created);
  });

  it("byId returns null for unknown id", async () => {
    const caller = createCaller({});
    expect(await caller.stations.byId({ id: "does-not-exist" })).toBeNull();
  });

  it("update modifies every field and preserves id", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create(paulista);
    const modified = {
      ...created,
      name: "Paulista Renamed",
      neighborhood: "Consolação",
      address: "Rua Augusta",
      lat: -23.55,
      lon: -46.65,
      type: "bus_stop",
      schematicX: 100,
      schematicY: 200,
    };
    const returned = await caller.stations.update(modified);
    expect(returned).toEqual(modified);

    const fetched = await caller.stations.byId({ id: created.id });
    expect(fetched).toEqual(modified);
  });

  it("delete removes the station", async () => {
    const caller = createCaller({});
    const created = await caller.stations.create(paulista);
    expect((await caller.stations.delete({ id: created.id })).deleted).toBe(1);
    expect(await caller.stations.list()).toEqual([]);
    expect(await caller.stations.byId({ id: created.id })).toBeNull();
  });

  it("delete on missing id returns deleted: 0", async () => {
    const caller = createCaller({});
    expect((await caller.stations.delete({ id: "does-not-exist" })).deleted).toBe(0);
  });
});
