"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";
import type { Route } from "@/domain/types";

export function RouteForm({ routeId }: { routeId: string }) {
  const utils = trpc.useUtils();
  const { select } = useSelection();
  const query = trpc.routes.byId.useQuery({ id: routeId });

  const update = trpc.routes.update.useMutation({
    onSuccess: () => {
      utils.routes.list.invalidate();
      utils.routes.byId.invalidate({ id: routeId });
    },
  });

  const del = trpc.routes.delete.useMutation({
    onSuccess: () => {
      utils.routes.list.invalidate();
      select(null);
    },
  });

  const [draft, setDraft] = useState<Route | null>(null);
  useEffect(() => {
    if (query.data) setDraft(query.data);
  }, [query.data]);

  if (query.isLoading || !draft) {
    return <div className="text-neutral-400 text-sm">Loading…</div>;
  }

  const set = <K extends keyof Route>(k: K, v: Route[K]) =>
    setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        update.mutate(draft);
      }}
    >
      <Field label="Name">
        <input
          className={inputClass}
          value={draft.name}
          onChange={(e) => set("name", e.target.value)}
          required
        />
      </Field>

      <Field label="Color">
        <div className="flex items-center gap-2">
          <input
            type="color"
            className="h-8 w-12 rounded border border-neutral-700 bg-neutral-900"
            value={draft.color}
            onChange={(e) => set("color", e.target.value)}
          />
          <input
            className={inputClass}
            value={draft.color}
            onChange={(e) => set("color", e.target.value)}
            pattern="^#[0-9a-fA-F]{6}$"
            title="Hex color, e.g. #ffcc00"
          />
        </div>
      </Field>

      <Field label="Vehicle type">
        <input
          className={inputClass}
          value={draft.vehicleType}
          placeholder="e.g. metro, bus, tram"
          onChange={(e) => set("vehicleType", e.target.value)}
        />
      </Field>

      <Field label="Avg. speed (km/h)">
        <input
          className={inputClass}
          type="number"
          min="1"
          step="1"
          value={draft.avgSpeedKmh}
          onChange={(e) => set("avgSpeedKmh", Number(e.target.value))}
        />
      </Field>

      <div className="pt-2 text-xs text-neutral-500">
        Directions: {draft.directions.length} · stops per direction editable in Slice 5.
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          className="flex-1 px-3 py-2 bg-neutral-100 text-neutral-900 rounded text-sm font-medium disabled:opacity-50"
          disabled={update.isPending}
        >
          {update.isPending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          className="px-3 py-2 border border-red-800 text-red-300 rounded text-sm hover:bg-red-950 disabled:opacity-50"
          onClick={() => del.mutate({ id: routeId })}
          disabled={del.isPending}
        >
          Delete
        </button>
      </div>

      {update.error ? (
        <div className="text-xs text-red-400">{update.error.message}</div>
      ) : null}
    </form>
  );
}

const inputClass =
  "w-full bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-sm focus:outline-none focus:border-neutral-500";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      {children}
    </label>
  );
}
