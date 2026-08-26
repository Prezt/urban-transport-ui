"use client";

import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";

export function StationList() {
  const { selection, select } = useSelection();
  const stations = trpc.stations.list.useQuery();
  const utils = trpc.useUtils();

  const create = trpc.stations.create.useMutation({
    onSuccess: (created) => {
      utils.stations.list.invalidate();
      select({ kind: "station", id: created.id });
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wide text-neutral-500">
          Stations
        </div>
        <button
          type="button"
          className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800 disabled:opacity-50"
          onClick={() =>
            create.mutate({
              name: "New station",
              neighborhood: "",
              address: "",
              lat: 0,
              lon: 0,
              type: "",
              schematicX: 0,
              schematicY: 0,
            })
          }
          disabled={create.isPending}
        >
          + New
        </button>
      </div>

      {stations.isLoading ? (
        <div className="text-neutral-400 text-sm">Loading…</div>
      ) : stations.data && stations.data.length > 0 ? (
        <ul className="space-y-1">
          {stations.data.map((s) => {
            const isSelected =
              selection?.kind === "station" && selection.id === s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`w-full text-left px-2 py-1 rounded text-sm ${
                    isSelected
                      ? "bg-neutral-800 text-white"
                      : "text-neutral-300 hover:bg-neutral-900"
                  }`}
                  onClick={() => select({ kind: "station", id: s.id })}
                >
                  {s.name}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="text-neutral-400 text-sm">No stations yet.</div>
      )}
    </div>
  );
}
