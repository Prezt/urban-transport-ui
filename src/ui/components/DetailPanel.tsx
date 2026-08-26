"use client";

import { useSelection } from "@/ui/hooks/useSelection";
import { StationForm } from "@/ui/forms/StationForm";

export function DetailPanel() {
  const { selection } = useSelection();

  return (
    <aside className="w-[400px] border-l border-neutral-800 bg-neutral-950 text-neutral-100 p-4 overflow-y-auto">
      <div className="text-xs uppercase tracking-wide text-neutral-500 mb-3">
        Details
      </div>
      {!selection ? (
        <div className="text-neutral-400 text-sm">Nothing selected.</div>
      ) : selection.kind === "station" ? (
        <StationForm key={selection.id} stationId={selection.id} />
      ) : (
        <div className="text-neutral-400 text-sm">
          {selection.kind} {selection.id} (no form yet)
        </div>
      )}
    </aside>
  );
}
