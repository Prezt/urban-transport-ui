"use client";

import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";
import { newId } from "@/domain/ids";

export function RouteList() {
  const { selection, select } = useSelection();
  const routes = trpc.routes.list.useQuery();
  const utils = trpc.useUtils();

  const create = trpc.routes.create.useMutation({
    onSuccess: (created) => {
      utils.routes.list.invalidate();
      select({ kind: "route", id: created.id });
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wide text-neutral-500">
          Routes
        </div>
        <button
          type="button"
          className="text-xs px-2 py-1 border border-neutral-700 rounded hover:bg-neutral-800 disabled:opacity-50"
          onClick={() =>
            create.mutate({
              name: "New route",
              color: "#888888",
              vehicleType: "",
              avgSpeedKmh: 30,
              directions: [
                {
                  id: newId(),
                  name: "outbound",
                  stops: [],
                  travelTimes: [],
                  schedule: [],
                },
              ],
            })
          }
          disabled={create.isPending}
        >
          + New
        </button>
      </div>

      {routes.isLoading ? (
        <div className="text-neutral-400 text-sm">Loading…</div>
      ) : routes.data && routes.data.length > 0 ? (
        <ul className="space-y-1">
          {routes.data.map((r) => {
            const isSelected =
              selection?.kind === "route" && selection.id === r.id;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  className={`w-full flex items-center gap-2 text-left px-2 py-1 rounded text-sm ${
                    isSelected
                      ? "bg-neutral-800 text-white"
                      : "text-neutral-300 hover:bg-neutral-900"
                  }`}
                  onClick={() => select({ kind: "route", id: r.id })}
                >
                  <span
                    className="inline-block w-3 h-3 rounded-sm border border-neutral-700"
                    style={{ backgroundColor: r.color }}
                  />
                  {r.name}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="text-neutral-400 text-sm">No routes yet.</div>
      )}
    </div>
  );
}
