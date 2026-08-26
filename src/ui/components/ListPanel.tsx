"use client";

import { StationList } from "./StationList";
import { RouteList } from "./RouteList";

export function ListPanel() {
  return (
    <aside className="w-80 border-r border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto space-y-6">
      <StationList />
      <RouteList />
    </aside>
  );
}
