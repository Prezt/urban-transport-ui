"use client";

import { StationList } from "./StationList";

export function ListPanel() {
  return (
    <aside className="w-80 border-r border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <StationList />
    </aside>
  );
}
