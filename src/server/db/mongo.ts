import { MongoClient, type Db } from "mongodb";

let clientPromise: Promise<MongoClient> | undefined;

function makeClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  return new MongoClient(uri).connect();
}

export function getMongoClient(): Promise<MongoClient> {
  if (!clientPromise) clientPromise = makeClient();
  return clientPromise;
}

export async function getDb(): Promise<Db> {
  const dbName = process.env.MONGODB_DB;
  if (!dbName) throw new Error("MONGODB_DB is not set");
  const client = await getMongoClient();
  return client.db(dbName);
}

export function _resetMongoClientForTests(): void {
  clientPromise = undefined;
}
