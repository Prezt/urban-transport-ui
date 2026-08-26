import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  _resetMongoClientForTests,
  getMongoClient,
} from "@/server/db/mongo";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_DB = "metro_builder_test";
});

afterAll(async () => {
  _resetMongoClientForTests();
  await mongod.stop();
});

describe("mongo smoke", () => {
  it("ping succeeds and prints mongo ok", async () => {
    const client = await getMongoClient();
    const res = await client.db("admin").command({ ping: 1 });
    expect(res.ok).toBe(1);
    console.log("mongo ok");
  });
});
