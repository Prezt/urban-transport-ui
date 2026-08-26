import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createCallerFactory } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";
import { _resetMongoClientForTests, getDb } from "@/server/db/mongo";
import { newId } from "@/domain/ids";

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
  await db.collection("routes").deleteMany({});
});

const line4 = {
  name: "Line 4 — Yellow",
  color: "#ffcc00",
  vehicleType: "metro",
  avgSpeedKmh: 40,
  directions: [
    { id: newId(), name: "outbound", stops: [], travelTimes: [], schedule: [] },
  ],
};

describe("routes router", () => {
  it("list is empty initially", async () => {
    const caller = createCaller({});
    expect(await caller.routes.list()).toEqual([]);
  });

  it("create → list round-trips every field", async () => {
    const caller = createCaller({});
    const created = await caller.routes.create(line4);
    expect(created.id).toBeTruthy();
    expect(created).toMatchObject(line4);

    const list = await caller.routes.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(created);
  });

  it("byId returns the created route", async () => {
    const caller = createCaller({});
    const created = await caller.routes.create(line4);
    expect(await caller.routes.byId({ id: created.id })).toEqual(created);
  });

  it("byId returns null for unknown id", async () => {
    const caller = createCaller({});
    expect(await caller.routes.byId({ id: "does-not-exist" })).toBeNull();
  });

  it("update modifies every field and preserves id", async () => {
    const caller = createCaller({});
    const created = await caller.routes.create(line4);
    const modified = {
      ...created,
      name: "Line 4 renamed",
      color: "#00ffcc",
      vehicleType: "bus",
      avgSpeedKmh: 25,
    };
    const returned = await caller.routes.update(modified);
    expect(returned).toEqual(modified);
    expect(await caller.routes.byId({ id: created.id })).toEqual(modified);
  });

  it("rejects malformed color", async () => {
    const caller = createCaller({});
    await expect(
      caller.routes.create({ ...line4, color: "yellow" }),
    ).rejects.toThrow();
  });

  it("rejects zero directions", async () => {
    const caller = createCaller({});
    await expect(
      caller.routes.create({ ...line4, directions: [] }),
    ).rejects.toThrow();
  });

  it("delete removes the route", async () => {
    const caller = createCaller({});
    const created = await caller.routes.create(line4);
    expect((await caller.routes.delete({ id: created.id })).deleted).toBe(1);
    expect(await caller.routes.list()).toEqual([]);
    expect(await caller.routes.byId({ id: created.id })).toBeNull();
  });

  it("delete on missing id returns deleted: 0", async () => {
    const caller = createCaller({});
    expect((await caller.routes.delete({ id: "does-not-exist" })).deleted).toBe(0);
  });
});
