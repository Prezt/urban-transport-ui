"use client";

import { useState } from "react";
import { trpc } from "@/ui/trpc";

export default function Page() {
  const utils = trpc.useUtils();
  const stations = trpc.stations.list.useQuery();
  const create = trpc.stations.create.useMutation({
    onSuccess: () => {
      utils.stations.list.invalidate();
      setName("");
    },
  });
  const [name, setName] = useState("");

  const canCreate = name.trim().length > 0 && !create.isPending;

  return (
    <main className="p-8 max-w-md mx-auto space-y-6">
      <h1 className="text-2xl font-semibold">METRO BUILDER</h1>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (canCreate) create.mutate({ name: name.trim() });
        }}
      >
        <input
          type="text"
          className="flex-1 border border-neutral-300 rounded px-3 py-2"
          placeholder="Station name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="submit"
          className="px-4 py-2 bg-neutral-900 text-white rounded disabled:opacity-50"
          disabled={!canCreate}
        >
          Create
        </button>
      </form>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-neutral-500 mb-2">
          Stations
        </h2>
        {stations.isLoading ? (
          <div className="text-neutral-400">Loading…</div>
        ) : stations.data && stations.data.length > 0 ? (
          <ul className="space-y-1">
            {stations.data.map((s) => (
              <li key={s.id} className="px-3 py-2 border border-neutral-200 rounded">
                {s.name}
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-neutral-400">No stations yet.</div>
        )}
      </section>
    </main>
  );
}
