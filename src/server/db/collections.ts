import type { Collection, Document } from "mongodb";
import { getDb } from "./mongo";
import type { Route, Station } from "@/domain/types";

export type StationDoc = Station;
export type RouteDoc = Route;
export type TransferDoc = Document;

export async function stationsCollection(): Promise<Collection<StationDoc>> {
  const db = await getDb();
  return db.collection<StationDoc>("stations");
}

export async function routesCollection(): Promise<Collection<RouteDoc>> {
  const db = await getDb();
  return db.collection<RouteDoc>("routes");
}

export async function transfersCollection(): Promise<Collection<TransferDoc>> {
  const db = await getDb();
  return db.collection<TransferDoc>("transfers");
}
