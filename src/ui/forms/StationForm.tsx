"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trpc } from "@/ui/trpc";
import { useSelection } from "@/ui/hooks/useSelection";
import type { Station } from "@/domain/types";

export function StationForm({ stationId }: { stationId: string }) {
  const utils = trpc.useUtils();
  const { select } = useSelection();
  const query = trpc.stations.byId.useQuery({ id: stationId });

  const update = trpc.stations.update.useMutation({
    onSuccess: () => {
      utils.stations.list.invalidate();
      utils.stations.byId.invalidate({ id: stationId });
    },
  });

  const del = trpc.stations.delete.useMutation({
    onSuccess: () => {
      utils.stations.list.invalidate();
      select(null);
    },
  });

  const [draft, setDraft] = useState<Station | null>(null);
  useEffect(() => {
    if (query.data) setDraft(query.data);
  }, [query.data]);

  if (query.isLoading || !draft) {
    return <div className="text-neutral-400 text-sm">Loading…</div>;
  }

  const set = <K extends keyof Station>(k: K, v: Station[K]) =>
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

      <Field label="Type">
        <input
          className={inputClass}
          value={draft.type}
          placeholder="e.g. metro_station, bus_stop"
          onChange={(e) => set("type", e.target.value)}
        />
      </Field>

      <Field label="Neighborhood">
        <input
          className={inputClass}
          value={draft.neighborhood}
          onChange={(e) => set("neighborhood", e.target.value)}
        />
      </Field>

      <Field label="Address">
        <input
          className={inputClass}
          value={draft.address}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Lat">
          <input
            className={inputClass}
            type="number"
            step="0.0001"
            value={draft.lat}
            onChange={(e) => set("lat", Number(e.target.value))}
          />
        </Field>
        <Field label="Lon">
          <input
            className={inputClass}
            type="number"
            step="0.0001"
            value={draft.lon}
            onChange={(e) => set("lon", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Schematic X">
          <input
            className={inputClass}
            type="number"
            value={draft.schematicX}
            onChange={(e) => set("schematicX", Number(e.target.value))}
          />
        </Field>
        <Field label="Schematic Y">
          <input
            className={inputClass}
            type="number"
            value={draft.schematicY}
            onChange={(e) => set("schematicY", Number(e.target.value))}
          />
        </Field>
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
          onClick={() => del.mutate({ id: stationId })}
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
